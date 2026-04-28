import { randomUUID } from "crypto";

/**
 * 生成唯一的 sessionId
 *
 * @param prefix - 可选的前缀，用于区分不同类型的 session
 * @returns 格式为 `{prefix}_{uuid}` 或 `{uuid}`
 */
export function createSessionId(prefix: string = "chat"): string {
  const uuid = randomUUID();
  return `${prefix}_${uuid}`;
}

/**
 * 生成带时间戳的 sessionId，便于按时间排序和追踪
 *
 * @param prefix - 可选的前缀
 * @returns 格式为 `{prefix}_{timestamp}_{uuid}` 或 `{timestamp}_{uuid}`
 */
export function createTimestampedSessionId(prefix: string = "chat"): string {
  const uuid = randomUUID();
  const timestamp = Date.now();
  return `${prefix}_${timestamp}_${uuid}`;
}
