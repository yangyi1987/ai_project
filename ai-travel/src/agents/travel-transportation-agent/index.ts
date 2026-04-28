import { BaseTravelAgent } from "@/agents/shared/base-agent.js";
import type { AgentEvent } from "@/agents/shared/types.js";
import { xiaohongshu_tools } from "@/mcp/xiaohongshu_mcp.js";
import { SYSTEM_PROMPT } from "./prompt.js";

// 只保留搜索和详情工具，减少无关工具干扰
const transportTools = xiaohongshu_tools.filter((t) =>
  ["search_feeds", "get_feed_detail"].includes(t.name),
);

// --- TravelTransportationAgent ---

export type { AgentEvent };

export class TravelTransportationAgent extends BaseTravelAgent {
  constructor(threadId = "default") {
    super({
      threadId,
      tools: transportTools,
      systemPrompt: SYSTEM_PROMPT,
    });
  }
}
