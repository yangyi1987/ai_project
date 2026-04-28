import { transportation_tool } from "@/mcp/12306_mcp.js";
import { amap_tools } from "@/mcp/amap_mcp.js";
import { xiaohongshu_tools } from "@/mcp/xiaohongshu_mcp.js";
import { BaseTravelAgent } from "@/agents/shared/base-agent.js";
import type { AgentEvent } from "@/agents/shared/types.js";
import { SYSTEM_PROMPT } from "./prompt.js";

// 只保留小红书搜索和详情工具
const searchTools = xiaohongshu_tools.filter((t) =>
  ["search_feeds", "get_feed_detail"].includes(t.name),
);

// --- TravelPlanningAgent ---

export type { AgentEvent };

export interface TravelDetails {
  origin: string; // 出发地
  destination: string; // 目的地
  startDate?: string; // 出发日期 (yyyy-MM-dd)
  days?: number; // 天数
  nights?: number; // 晚数
  travelers?: string; // 出行人数描述
  budget?: string; // 预算范围
  preferences?: string; // 偏好
}

export class TravelPlanningAgent extends BaseTravelAgent {
  constructor(threadId = "default") {
    super({
      threadId,
      tools: [...amap_tools, ...transportation_tool, ...searchTools],
      systemPrompt: SYSTEM_PROMPT,
    });
  }

  /**
   * 流式规划行程，将出行详情作为上下文注入
   */
  async *streamWithDetails(
    details: TravelDetails,
  ): AsyncGenerator<AgentEvent> {
    const parts: string[] = [];

    if (details.origin) parts.push(`出发地：${details.origin}`);
    if (details.destination) parts.push(`目的地：${details.destination}`);
    if (details.startDate) parts.push(`出发日期：${details.startDate}`);
    if (details.days) parts.push(`天数：${details.days}天`);
    if (details.nights) parts.push(`晚数：${details.nights}晚`);
    if (details.travelers) parts.push(`出行人数：${details.travelers}`);
    if (details.budget) parts.push(`预算：${details.budget}`);
    if (details.preferences) parts.push(`偏好：${details.preferences}`);

    const systemContext = `用户出行详情如下，请根据这些信息制定完整的行程方案：\n${parts.join("\n")}`;

    yield* this.streamWithContext(
      "请根据以上出行详情，制定一个详细的多日行程方案。需要查询真实的交通车次和景点信息，合理安排每日的游玩时间和交通时间。",
      systemContext,
    );
  }

  /**
   * 流式规划行程，自由文本输入
   */
  async *streamPlan(message: string): AsyncGenerator<AgentEvent> {
    yield* this.stream(message);
  }
}
