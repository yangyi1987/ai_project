import type { BaseMessage } from "@langchain/core/messages";
import type { EventLogEntry } from "./types";
import { logger } from "@utils/logger";

function messageTypeToEventType(
  msg: BaseMessage,
): EventLogEntry["type"] {
  const type = msg._getType?.() ?? msg.type;
  switch (type) {
    case "human":
      return "human";
    case "ai":
      return "ai";
    case "tool":
      return "tool_result";
    case "system":
      return "system";
    default:
      return "system";
  }
}

/**
 * 内存实现的 EventLogger
 * 后续可扩展 Redis List / MongoDB 实现
 */
export class InMemoryEventLogger {
  private logs = new Map<string, EventLogEntry[]>();
  private counters = new Map<string, number>();

  private nextIndex(sessionId: string): number {
    const current = this.counters.get(sessionId) ?? 0;
    const next = current + 1;
    this.counters.set(sessionId, next);
    return next;
  }

  async append(sessionId: string, messages: BaseMessage[]): Promise<void> {
    let entries = this.logs.get(sessionId);
    if (!entries) {
      entries = [];
      this.logs.set(sessionId, entries);
    }

    for (const msg of messages) {
      const entry: EventLogEntry = {
        session_id: sessionId,
        timestamp: new Date().toISOString(),
        type: messageTypeToEventType(msg),
        content: typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content),
        message_index: this.nextIndex(sessionId),
      };
      entries.push(entry);
    }

    logger.debug(
      `[event-logger] session=${sessionId}, 已记录 ${messages.length} 条事件，总计 ${entries.length} 条`,
    );
  }

  async getRange(
    sessionId: string,
    fromIndex: number,
    toIndex?: number,
  ): Promise<EventLogEntry[]> {
    const entries = this.logs.get(sessionId) ?? [];
    return entries.filter(
      (e) =>
        e.message_index >= fromIndex &&
        (toIndex === undefined || e.message_index <= toIndex),
    );
  }

  async getAll(sessionId: string): Promise<EventLogEntry[]> {
    return this.logs.get(sessionId) ?? [];
  }

  /** 获取最后的消息索引 */
  async getLastIndex(sessionId: string): Promise<number> {
    return this.counters.get(sessionId) ?? -1;
  }

  async delete(sessionId: string): Promise<void> {
    this.logs.delete(sessionId);
    this.counters.delete(sessionId);
  }
}
