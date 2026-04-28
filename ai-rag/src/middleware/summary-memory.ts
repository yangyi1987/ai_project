import { BaseLanguageModel } from "@langchain/core/language_models/base";
import { BaseMessage, RemoveMessage, SystemMessage } from "@langchain/core/messages";
import { createMiddleware } from "langchain";
import { z } from "zod";

// ─── Summary Schema ─────────────────────────────────────────────

export const SummarySchema = z.object({
  user_goal: z.string().optional(),
  key_topics: z.array(z.string()).default([]),
  decisions: z.array(z.string()).default([]),
  open_questions: z.array(z.string()).default([]),
});

export type Summary = z.infer<typeof SummarySchema>;

export const EMPTY_SUMMARY: Summary = {
  user_goal: "",
  key_topics: [],
  decisions: [],
  open_questions: [],
};

const SUMMARY_PREFIX = "SUMMARY_JSON:";

// ─── Helpers ─────────────────────────────────────────────────────

function findSummaryMessage(
  messages: BaseMessage[],
): BaseMessage | undefined {
  return messages.find(
    (m) =>
      m._getType() === "system" &&
      typeof m.content === "string" &&
      m.content.startsWith(SUMMARY_PREFIX),
  );
}

function parseSummary(msg: BaseMessage | undefined): Summary {
  if (!msg || typeof msg.content !== "string") return { ...EMPTY_SUMMARY };
  try {
    return SummarySchema.parse(JSON.parse(msg.content.slice(SUMMARY_PREFIX.length)));
  } catch {
    return { ...EMPTY_SUMMARY };
  }
}

function messagesToText(messages: BaseMessage[]): string {
  return messages
    .map((m) => {
      const role = m._getType();
      const content =
        typeof m.content === "string" ? m.content : JSON.stringify(m.content);
      return `[${role}]: ${content}`;
    })
    .join("\n");
}

function extractJson(text: string): string {
  const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  return match ? match[1]! : text;
}

// ─── Middleware ──────────────────────────────────────────────────

export interface SummaryMemoryConfig {
  /** LLM 用于增量更新 summary */
  llm: BaseLanguageModel;
  /** 取最近 N 条消息作为增量输入，默认 6 */
  windowSize?: number;
  /** 自定义 summary 更新 prompt */
  summaryPrompt?: (existing: Summary, recent: string) => string;
}

export function createSummaryMemoryMiddleware(config: SummaryMemoryConfig) {
  const {
    llm,
    windowSize = 6,
    summaryPrompt = defaultSummaryPrompt,
  } = config;

  return createMiddleware({
    name: "StructuredSummaryMiddleware",

    async afterModel(state) {
      const messages = state.messages;

      // 找到已有 summary message
      const existingSummaryMsg = findSummaryMessage(messages);
      const existingSummary = parseSummary(existingSummaryMsg);

      // 取最近对话（增量部分）
      const recentMessages = messages.slice(-windowSize);
      const recentText = messagesToText(recentMessages);

      // 调用 LLM 增量更新
      const prompt = summaryPrompt(existingSummary, recentText);

      let newSummary: Summary;
      try {
        const res = await llm.invoke(prompt);
        const text =
          typeof res.content === "string"
            ? res.content
            : JSON.stringify(res.content);
        newSummary = SummarySchema.parse(JSON.parse(extractJson(text)));
      } catch (error) {
        console.error("[summary-memory] LLM update failed:", error);
        return undefined;
      }

      return {
        messages: [
          // 删除旧 summary
          ...(existingSummaryMsg
            ? [new RemoveMessage({ id: existingSummaryMsg.id! })]
            : []),
          // 插入新 summary
          new SystemMessage({
            content: `${SUMMARY_PREFIX}${JSON.stringify(newSummary)}`,
          }),
        ],
      };
    },
  });
}

// ─── Default Prompt ──────────────────────────────────────────────

function defaultSummaryPrompt(existing: Summary, recent: string): string {
  return `你是一个 memory 更新器。根据已有摘要和新对话，增量更新摘要。

规则：
1. 只更新有变化的部分，保持其他部分不变
2. key_topics 保留最近 5 个话题
3. decisions 是追加式的，不要删除已有条目
4. open_questions 只保留尚未解决的问题
5. 严格输出 JSON，不要解释

已有摘要：
${JSON.stringify(existing, null, 2)}

新对话：
${recent}

输出更新后的完整 JSON：`;
}

export default createSummaryMemoryMiddleware;
