import { parseEventStream } from "@/agents/shared/stream.js";
import type {
  AgentEvent,
  Location,
  RouteData,
  RouteSegment,
} from "@/agents/shared/types.js";
import { amap_tools } from "@/mcp/amap_mcp.js";
import { createLLM, createQwenLLM } from "@/services/llm.js";
import { HumanMessage } from "@langchain/core/messages";
import { MemorySaver } from "@langchain/langgraph";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { z } from "zod";
import { SYSTEM_PROMPT } from "./prompt.js";
import { optimizeRouteTool } from "./tools.js";

// --- 路线数据结构 ---

const LocationSchema = z.object({
  name: z.string().describe("地点名称"),
  lat: z.number().describe("纬度"),
  lng: z.number().describe("经度"),
});

const RouteSegmentSchema = z.object({
  from: z.string().describe("起点名称"),
  to: z.string().describe("终点名称"),
  distanceKm: z.number().describe("两地点间距离（公里）"),
});

export const RouteResponseSchema = z.object({
  routeType: z
    .enum(["circular", "one-way"])
    .describe("路线类型：circular=环线（返回起点），one-way=单向线路"),
  locations: z.array(LocationSchema).describe("按最优顺序排列的地点列表"),
  segments: z
    .array(RouteSegmentSchema)
    .describe("各路段详情（起点→终点+距离）"),
  totalDistanceKm: z.number().describe("路线总距离（公里）"),
});

export type RouteResponse = z.infer<typeof RouteResponseSchema>;

// 重导出共享类型，保持向后兼容
export type { AgentEvent, Location, RouteData, RouteSegment };

// --- TravelRouteAgent ---

export class TravelRouteAgent {
  private graph;
  private threadId: string;

  constructor(threadId = "default") {
    const llm = createLLM() || createQwenLLM();

    this.graph = createReactAgent({
      llm,
      tools: [optimizeRouteTool, ...amap_tools],
      messageModifier: SYSTEM_PROMPT,
      checkpointer: new MemorySaver(),
      responseFormat: {
        schema: RouteResponseSchema,
        prompt:
          "根据对话中的路线优化结果，以JSON格式提取结构化路线数据。确保地点按最优顺序排列，距离数据准确。",
      },
    });

    this.threadId = threadId;
  }

  /**
   * 流式对话，逐步返回 Agent 事件（文本 + 工具调用过程）
   */
  async *stream(message: string): AsyncGenerator<AgentEvent> {
    const config = {
      configurable: { thread_id: this.threadId },
      version: "v2" as const,
      recursionLimit: 100,
    };

    const eventStream = this.graph.streamEvents(
      { messages: [new HumanMessage(message)] },
      config,
    );

    yield* parseEventStream(eventStream);

    // 流结束后从 checkpoint 获取结构化响应
    const state = await this.graph.getState(config);
    if (state.values.structuredResponse) {
      yield {
        type: "structured_response",
        data: state.values.structuredResponse as RouteResponse,
      };
    }
  }

  /**
   * 从工具输出消息中解析 optimize_route 的返回结果
   */
  private parseRouteFromToolMessages(messages: any[]): RouteResponse | null {
    for (const msg of messages) {
      if (msg._getType?.() !== "tool") continue;
      const content = typeof msg.content === "string" ? msg.content : null;
      if (!content) continue;
      try {
        const data = JSON.parse(content);
        if (data.orderedLocations && data.segments) {
          return {
            routeType: data.routeType,
            locations: data.orderedLocations.map((l: any) => ({
              name: l.name,
              lat: l.lat,
              lng: l.lng,
            })),
            segments: data.segments,
            totalDistanceKm: data.totalDistanceKm,
          };
        }
      } catch {
        // 不是 JSON，跳过
      }
    }
    return null;
  }

  /**
   * 完整对话，返回结构化路线数据
   *
   * 优先使用 structuredResponse (createReactAgent responseFormat)；
   * 若 Qwen 不支持 withStructuredOutput，则从工具输出中解析。
   */
  async invoke(message: string): Promise<RouteResponse> {
    try {
      const result = await this.graph.invoke(
        { messages: [new HumanMessage(message)] },
        {
          configurable: { thread_id: this.threadId },
          recursionLimit: 100,
        },
      );

      if (result.structuredResponse) {
        return result.structuredResponse as RouteResponse;
      }
    } catch {
      // structuredResponse 生成失败 (如 Qwen withStructuredOutput 不兼容)
      // 降级: 从 graph state 中获取工具消息并解析
    }

    // 降级: 从 checkpoint 获取已完成的工具调用结果
    const config = {
      configurable: { thread_id: this.threadId },
    };
    const state = await this.graph.getState(config);
    const messages = state.values.messages ?? [];

    const route = this.parseRouteFromToolMessages(messages);
    if (route) return route;

    throw new Error(
      "Route Agent 无法生成路线数据: structuredResponse 和工具输出均未包含有效数据",
    );
  }
}
