import type { SummaryState } from "./types";

/**
 * 增量更新 Prompt：将已有 summary 和新消息合并
 */
export function buildIncrementalPrompt(
  existingSummary: SummaryState,
  messages: { type: string; content: string }[],
  fromIndex: number,
  toIndex: number,
): string {
  return `你是一个精确的记忆更新器。

## 已有摘要
${JSON.stringify(existingSummary, null, 2)}

## 新增对话（从消息 #${fromIndex} 到 #${toIndex}）
${messages.map((m) => `[${m.type}] ${m.content}`).join("\n")}

## 更新规则
1. **合并而非替换**：将新信息合并到已有字段，不要重写整个字段
2. **decisions 只追加**：新的决策追加到 decisions 数组，不删除旧的
3. **key_topics 合并**：保留已有 topics，只新增不删除
4. **user_goal 取最新**：如果用户表达了新目标，替换旧目标
5. **open_questions 更新**：已解决的删除，新问题追加
6. **禁止省略**：不要用"等"、"等等"省略已有信息
7. **summary_version 递增 1**
8. **last_updated 设为当前 ISO 时间戳**

## 输出格式
严格输出 JSON（不要 markdown 代码块），匹配以下字段：
{
  "user_goal": "string",
  "current_task": "string",
  "key_topics": ["string"],
  "decisions": [{"content": "string", "reason": "string", "timestamp": "ISO string"}],
  "constraints": ["string"],
  "open_questions": ["string"],
  "summary_version": number,
  "last_updated": "ISO string",
  "message_range": {"first_msg_index": number, "last_msg_index": number}
}`;
}

/**
 * 全量重建 Prompt：从 Event Log 一次性生成 summary
 */
export function buildRebuildPrompt(
  events: { type: string; content: string; message_index: number }[],
): string {
  return `你是一个精确的记忆重建器。以下是完整的对话记录，请生成结构化摘要。

## 完整对话记录
${events.map((e) => `[#${e.message_index} ${e.type}] ${e.content}`).join("\n")}

## 重建规则
1. 提取所有关键决策和原因
2. 保留用户明确表达的目标
3. 列出所有未解决的问题
4. 记录所有约束条件
5. 不要遗漏任何重要信息
6. **summary_version 设为 0**（全量重建重置版本号）
7. **last_updated 设为当前 ISO 时间戳**
8. **message_range 覆盖全部消息范围**

## 输出格式
严格输出 JSON（不要 markdown 代码块），匹配以下字段：
{
  "user_goal": "string",
  "current_task": "string",
  "key_topics": ["string"],
  "decisions": [{"content": "string", "reason": "string", "timestamp": "ISO string"}],
  "constraints": ["string"],
  "open_questions": ["string"],
  "summary_version": 0,
  "last_updated": "ISO string",
  "message_range": {"first_msg_index": ${events[0]?.message_index ?? 0}, "last_msg_index": ${events[events.length - 1]?.message_index ?? 0}}
}`;
}
