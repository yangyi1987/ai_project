import { randomUUID } from "crypto";

/**
 * 生成唯一的 sessionId
 * 使用 UUID v4 确保全局唯一性
 *
 * @param prefix - 可选的前缀，用于区分不同类型的 session
 * @returns 唯一的 sessionId，格式为 `{prefix}_{uuid}` 或 `{uuid}`
 *
 * @example
 * ```ts
 * const sessionId = createSessionId(); // "550e8400-e29b-41d4-a716-446655440000"
 * const chatSessionId = createSessionId('chat'); // "chat_550e8400-e29b-41d4-a716-446655440000"
 * ```
 */
export function createSessionId(prefix?: string): string {
  const uuid = randomUUID();
  return prefix ? `${prefix}_${uuid}` : uuid;
}

/**
 * 生成带时间戳的 sessionId
 * 格式: `{prefix}_{timestamp}_{uuid}` 或 `{timestamp}_{uuid}`
 * 便于按时间排序和追踪
 *
 * @param prefix - 可选的前缀
 * @returns 带时间戳的唯一 sessionId
 *
 * @example
 * ```ts
 * const sessionId = createTimestampedSessionId('user'); // "user_1710691200000_550e8400-e29b-41d4-a716-446655440000"
 * ```
 */
export function createTimestampedSessionId(prefix?: string): string {
  const uuid = randomUUID();
  const timestamp = Date.now();
  return prefix ? `${prefix}_${timestamp}_${uuid}` : `${timestamp}_${uuid}`;
}
