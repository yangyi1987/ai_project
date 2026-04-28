import type { SummaryState } from "@agents/summarizationMessage/types";
import { getRedisClient } from "@redis/index";
import { logger } from "@utils/logger";

const KEY_PREFIX = "summaries:";

/**
 * Redis 实现的 SummarizationMessageStore
 * 以 messageId 为 key 读写 SummaryState
 */
export class RedisSummarizationMessageStore {
  private getKey(messageId: string): string {
    return `${KEY_PREFIX}${messageId}`;
  }

  /**
   * 根据 messageId 获取 SummaryState
   * @returns SummaryState 或 undefined（key 不存在时）
   */
  async get(messageId: string): Promise<SummaryState | undefined> {
    const client = getRedisClient();
    const data = await client.get(this.getKey(messageId));
    if (!data) return undefined;

    try {
      return JSON.parse(data) as SummaryState;
    } catch (error) {
      logger.error(`[redis-summary] 解析失败 messageId=${messageId}:`, error);
      return undefined;
    }
  }

  /**
   * 根据 messageId 写入 SummaryState
   * @param ttl 过期时间（秒），默认不过期
   */
  async set(
    messageId: string,
    summary: SummaryState,
    ttl?: number,
  ): Promise<void> {
    const client = getRedisClient();
    const key = this.getKey(messageId);
    const value = JSON.stringify(summary);

    if (ttl && ttl > 0) {
      await client.set(key, value, "EX", ttl);
    } else {
      await client.set(key, value);
    }

    logger.debug(
      `[redis-summary] 已写入 messageId=${messageId}, version=${summary.summary_version}`,
    );
  }

  /**
   * 根据 messageId 删除 SummaryState
   */
  async delete(messageId: string): Promise<boolean> {
    const client = getRedisClient();
    const result = await client.del(this.getKey(messageId));
    return result > 0;
  }

  /**
   * 检查 messageId 是否存在
   */
  async exists(messageId: string): Promise<boolean> {
    const client = getRedisClient();
    const result = await client.exists(this.getKey(messageId));
    return result === 1;
  }
}
