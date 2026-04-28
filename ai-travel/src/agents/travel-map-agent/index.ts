import { BaseTravelAgent } from "@/agents/shared/base-agent.js";
import type { AgentEvent, Location } from "@/agents/shared/types.js";
import { transportation_tool } from "@/mcp/12306_mcp.js";
import { amap_tools } from "@/mcp/amap_mcp.js";
import { SYSTEM_PROMPT } from "./prompt.js";

// --- TravelMapAgent ---

export type { AgentEvent, Location };

export class TravelMapAgent extends BaseTravelAgent {
  constructor(threadId = "default") {
    super({
      threadId,
      tools: [...amap_tools, ...transportation_tool],
      systemPrompt: SYSTEM_PROMPT,
    });
  }

  /**
   * 流式对话，将景点数据作为上下文注入 Agent
   */
  async *streamWithLocations(
    message: string,
    locations: Location[],
  ): AsyncGenerator<AgentEvent> {
    yield* this.streamWithContext(
      message,
      `如下是各个地点信息：\n ${JSON.stringify(locations)}`,
      { context: { locations } },
    );
  }
}
