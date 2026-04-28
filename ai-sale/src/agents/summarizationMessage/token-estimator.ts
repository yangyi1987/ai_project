import type { BaseMessage } from "@langchain/core/messages";

/**
 * 粗略估算文本的 token 数
 * 中文约 1.5 字/token，英文约 4 字符/token
 */
export function estimateTokens(text: string): number {
  if (!text || typeof text !== "string") return 0;
  const chineseChars = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  const otherChars = text.length - chineseChars;
  return Math.ceil(chineseChars / 1.5 + otherChars / 4);
}

/** 估算一组消息的总 token 数 */
export function estimateMessagesTokens(messages: BaseMessage[]): number {
  return messages.reduce(
    (sum, m) => sum + estimateTokens(String(m.content ?? "")),
    0,
  );
}

/** 过滤掉 summary 消息，只返回对话消息 */
export function filterNonSummaryMessages(messages: BaseMessage[]): BaseMessage[] {
  return messages.filter(
    (m) =>
      !(
        m._getType?.() === "system" &&
        typeof m.content === "string" &&
        m.content.includes("SUMMARY_JSON:")
      ),
  );
}

/** 过滤掉 system prompt 和 summary 消息 */
export function filterConversationMessages(messages: BaseMessage[]): BaseMessage[] {
  return messages.filter((m) => {
    const type = m._getType?.() ?? m.type;
    return type !== "system";
  });
}
