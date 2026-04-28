import { collectTextFromStream } from "@/agents/shared/stream.js";
import { TravelMapAgent } from "@/agents/travel-map-agent/index.js";
import { TravelRouteAgent } from "@/agents/travel-route-agent/index.js";
import { TravelTransportationAgent } from "@/agents/travel-transportation-agent/index.js";
import { createLLM } from "@/services/llm.js";
import { AIMessage } from "@langchain/core/messages";
import { SUPERVISOR_PROMPT } from "./prompt.js";
import { TravelPlanState } from "./state.js";

type State = typeof TravelPlanState.State;

// --- 懒加载 Agent 实例 ---

let _routeAgent: TravelRouteAgent | null = null;
let _mapAgent: TravelMapAgent | null = null;
let _transportAgent: TravelTransportationAgent | null = null;

function getRouteAgent() {
  if (!_routeAgent) _routeAgent = new TravelRouteAgent("sg-supervisor");
  return _routeAgent;
}
function getMapAgent() {
  if (!_mapAgent) _mapAgent = new TravelMapAgent("sg-supervisor");
  return _mapAgent;
}
function getTransportAgent() {
  if (!_transportAgent)
    _transportAgent = new TravelTransportationAgent("sg-supervisor");
  return _transportAgent;
}

// --- 节点函数 ---

/**
 * Supervisor 节点 — 分析意图，设置路由
 *
 * 首次调用时用 LLM 分析用户意图决定初始步骤；
 * 后续调用仅传递，由条件边 supervisorRouter 决定路由。
 */
export async function supervisorNode(state: State): Promise<Partial<State>> {
  // 仅在初始调用 (无 route/map/transport 产出) 时分析意图
  if (!state.route && !state.mapOutput && !state.transportOutput) {
    try {
      const llm = createLLM();
      const response = await llm.invoke([
        { role: "system" as const, content: SUPERVISOR_PROMPT },
        { role: "user" as const, content: state.userInput },
      ]);

      const content =
        typeof response.content === "string"
          ? response.content
          : JSON.stringify(response.content);

      // 从 LLM 响应中提取 JSON 数组
      const match = content.match(/\[[\s\S]*?\]/);
      if (match) {
        const steps: string[] = JSON.parse(match[0]);
        return { nextStep: steps[0] ?? "route" };
      }
    } catch {
      // LLM 路由失败，降级为规则路由 (条件边兜底)
    }
    return { nextStep: "route" };
  }

  // 后续调用: 条件边基于 state 自动判断，节点无需操作
  return {};
}

/**
 * Route 节点 — 调用路线优化 Agent
 */
export async function routeNode(state: State): Promise<Partial<State>> {
  try {
    const result = await getRouteAgent().invoke(state.userInput);

    // structuredResponse 可能返回 undefined (LLM 未生成有效 JSON)
    if (
      !result ||
      !result.routeType ||
      !result.locations ||
      !result.segments ||
      result.totalDistanceKm == null
    ) {
      throw new Error(`Route Agent 返回数据不完整: ${JSON.stringify(result)}`);
    }

    return {
      route: {
        routeType: result.routeType,
        locations: result.locations,
        segments: result.segments,
        totalDistanceKm: result.totalDistanceKm,
      },
      messages: [
        new AIMessage(
          `路线优化完成: ${result.locations.map((l) => l.name).join(" → ")}，总距离 ${result.totalDistanceKm.toFixed(1)} km`,
        ),
      ],
    };
  } catch (error: any) {
    return {
      errors: [
        {
          agent: "route",
          message: error.message ?? String(error),
          recoverable: false,
        },
      ],
    };
  }
}

/**
 * Map 节点 — 调用路线规划 Agent
 */
export async function mapNode(state: State): Promise<Partial<State>> {
  if (!state.route) {
    return {
      errors: [{ agent: "map", message: "缺少路线数据", recoverable: false }],
    };
  }

  try {
    const travelPath = state.route.segments
      .map((s) => `${s.from} → ${s.to}`)
      .join("，然后从");
    const mapRequest = `请为以下路线规划详细的交通方案：${travelPath}。请直接输出规划结果，不要询问用户。`;
    const stream = getMapAgent().streamWithLocations(
      mapRequest,
      state.route.locations,
    );
    const text = await collectTextFromStream(stream);
    return { mapOutput: text };
  } catch (error: any) {
    return {
      errors: [
        {
          agent: "map",
          message: error.message ?? String(error),
          recoverable: true,
        },
      ],
    };
  }
}

/**
 * Transport 节点 — 调用交通方案 Agent
 */
export async function transportNode(state: State): Promise<Partial<State>> {
  if (!state.route) {
    return {
      errors: [
        {
          agent: "transport",
          message: "缺少路线数据",
          recoverable: false,
        },
      ],
    };
  }

  const shortSegments = state.route.segments.filter(
    (seg) => seg.distanceKm < 100,
  );

  if (shortSegments.length === 0) {
    return { transportOutput: "无短距离路段需要查询交通方案" };
  }

  try {
    const messages = shortSegments.map(
      (seg) =>
        `从${seg.from}到${seg.to}的交通出行方案，两地距离约${seg.distanceKm}公里`,
    );
    const stream = getTransportAgent().streamMessages(messages);
    const text = await collectTextFromStream(stream);
    return { transportOutput: text };
  } catch (error: any) {
    return {
      errors: [
        {
          agent: "transport",
          message: error.message ?? String(error),
          recoverable: true,
        },
      ],
    };
  }
}

/**
 * Finalize 节点 — 汇总所有结果
 */
export async function finalizeNode(state: State): Promise<Partial<State>> {
  const parts: string[] = [];

  if (state.route) {
    parts.push(`路线: ${state.route.locations.map((l) => l.name).join(" → ")}`);
    parts.push(`总距离: ${state.route.totalDistanceKm.toFixed(1)} km`);
  }

  if (state.mapOutput) {
    parts.push(`\n=== 路线规划 ===\n${state.mapOutput}`);
  }

  if (state.transportOutput) {
    parts.push(`\n=== 交通方案 ===\n${state.transportOutput}`);
  }

  if (state.errors.length > 0) {
    parts.push(
      `\n⚠ 部分步骤失败: ${state.errors.map((e) => `${e.agent}: ${e.message}`).join("; ")}`,
    );
  }

  return {
    messages: [new AIMessage(parts.join("\n"))],
  };
}
