import type { SummaryState, ValidationResult } from "./types";
import { logger } from "@utils/logger";

/**
 * 字段级 Diff 校验：检测增量更新是否丢失关键信息
 */
export function validateSummaryUpdate(
  oldSummary: SummaryState,
  newSummary: SummaryState,
): ValidationResult {
  const errors: string[] = [];

  // 1. decisions 只能增加，不能减少
  if (newSummary.decisions.length < oldSummary.decisions.length) {
    errors.push(
      `decisions 数量减少: ${oldSummary.decisions.length} → ${newSummary.decisions.length}`,
    );
  }

  // 2. key_topics 保留率检查（至少保留 50%）
  if (oldSummary.key_topics.length > 0) {
    const retainedTopics = oldSummary.key_topics.filter((t) =>
      newSummary.key_topics.includes(t),
    );
    const retentionRate = retainedTopics.length / oldSummary.key_topics.length;
    if (retentionRate < 0.5) {
      errors.push(
        `key_topics 丢失过多: 保留 ${retainedTopics.length}/${oldSummary.key_topics.length} (${Math.round(retentionRate * 100)}%)`,
      );
    }
  }

  // 3. user_goal 不应为空（如果之前有值）
  if (oldSummary.user_goal && !newSummary.user_goal) {
    errors.push("user_goal 被清空");
  }

  // 4. constraints 保留率检查
  if (oldSummary.constraints.length > 0) {
    const retainedConstraints = oldSummary.constraints.filter((c) =>
      newSummary.constraints.includes(c),
    );
    if (
      retainedConstraints.length < oldSummary.constraints.length * 0.5
    ) {
      errors.push(
        `constraints 丢失过多: 保留 ${retainedConstraints.length}/${oldSummary.constraints.length}`,
      );
    }
  }

  // 5. message_range 连续性检查
  if (oldSummary.message_range && newSummary.message_range) {
    if (newSummary.message_range.first_msg_index > oldSummary.message_range.last_msg_index + 1) {
      errors.push(
        `message_range 不连续: 上次截止 #${oldSummary.message_range.last_msg_index}, 本次从 #${newSummary.message_range.first_msg_index} 开始`,
      );
    }
  }

  if (errors.length > 0) {
    logger.warn("[summary-validator] 校验失败:", errors);
  }

  return { valid: errors.length === 0, errors };
}
