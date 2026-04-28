import type { SummaryState } from "./types";
import { logger } from "@utils/logger";

/**
 * 内存实现的 SummaryStore
 * 后续可扩展 Redis / MongoDB 实现
 */
export class InMemorySummaryStore {
  private store = new Map<string, SummaryState>();

  async get(sessionId: string): Promise<SummaryState | undefined> {
    return this.store.get(sessionId);
  }

  async set(sessionId: string, summary: SummaryState): Promise<void> {
    this.store.set(sessionId, summary);
    logger.debug(
      `[summary-store] 已更新 session=${sessionId}, version=${summary.summary_version}`,
    );
  }

  async delete(sessionId: string): Promise<void> {
    this.store.delete(sessionId);
  }

  /** 获取所有 session（调试用） */
  getAll(): Map<string, SummaryState> {
    return this.store;
  }
}
