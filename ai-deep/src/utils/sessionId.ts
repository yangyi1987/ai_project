import { randomUUID } from "crypto";

/**
 * 创建一个新的 sessionId（基于 UUID v4）
 */
export function createSessionId(): string {
  return randomUUID();
}
