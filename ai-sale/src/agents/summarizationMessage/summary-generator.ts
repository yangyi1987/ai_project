import type { SummaryState, EventLogEntry } from "./types";
import { SummaryStateSchema } from "./types";
import { buildIncrementalPrompt, buildRebuildPrompt } from "./prompts";
import { logger } from "@utils/logger";

/**
 * 解析 LLM 返回的 JSON（兼容 markdown 代码块包裹）
 */
function parseSummaryResponse(content: string): SummaryState {
  let jsonStr = content.trim();

  // 处理 ```json ... ``` 包裹
  const fenceMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) {
    jsonStr = fenceMatch[1].trim();
  }

  return SummaryStateSchema.parse(JSON.parse(jsonStr));
}

export interface SummaryGeneratorDeps {
  llm: { invoke: (input: string) => Promise<{ content: string }> };
}

export class SummaryGenerator {
  private llm: SummaryGeneratorDeps["llm"];

  constructor(deps: SummaryGeneratorDeps) {
    this.llm = deps.llm;
  }

  /**
   * 增量更新：将新消息合并到已有 summary
   */
  async updateIncremental(
    existingSummary: SummaryState | undefined,
    incrementalMessages: EventLogEntry[],
  ): Promise<SummaryState> {
    const summary = existingSummary ?? {
      user_goal: "",
      current_task: "",
      key_topics: [],
      decisions: [],
      constraints: [],
      open_questions: [],
      summary_version: 0,
      last_updated: "",
    };

    const lastSummaryIndex = summary.message_range?.last_msg_index ?? -1;
    const currentIndex =
      incrementalMessages.length > 0
        ? incrementalMessages[incrementalMessages.length - 1].message_index
        : lastSummaryIndex;

    const prompt = buildIncrementalPrompt(
      summary,
      incrementalMessages.map((e) => ({ type: e.type, content: e.content })),
      lastSummaryIndex + 1,
      currentIndex,
    );

    logger.info(
      `[summary-generator] 增量更新: ${incrementalMessages.length} 条新消息`,
    );

    const res = await this.llm.invoke(prompt);
    const newSummary = parseSummaryResponse(res.content);

    // 确保 message_range 正确
    if (!newSummary.message_range) {
      newSummary.message_range = {
        first_msg_index: lastSummaryIndex + 1,
        last_msg_index: currentIndex,
      };
    }

    logger.info(
      `[summary-generator] 增量完成: version ${newSummary.summary_version}`,
    );
    return newSummary;
  }

  /**
   * 全量重建：从 Event Log 一次性生成 summary
   */
  async rebuild(allEvents: EventLogEntry[]): Promise<SummaryState> {
    if (allEvents.length === 0) {
      throw new Error("[summary-generator] 全量重建需要至少一条事件记录");
    }

    const prompt = buildRebuildPrompt(allEvents);

    logger.info(
      `[summary-generator] 全量重建: ${allEvents.length} 条事件`,
    );

    const res = await this.llm.invoke(prompt);
    const summary = parseSummaryResponse(res.content);

    // 确保 message_range 覆盖全部
    if (!summary.message_range) {
      summary.message_range = {
        first_msg_index: allEvents[0].message_index,
        last_msg_index: allEvents[allEvents.length - 1].message_index,
      };
    }

    logger.info(
      `[summary-generator] 全量重建完成: version ${summary.summary_version}, 范围 #${summary.message_range.first_msg_index}-#${summary.message_range.last_msg_index}`,
    );
    return summary;
  }
}
