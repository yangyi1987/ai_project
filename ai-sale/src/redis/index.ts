import Redis from "ioredis";
import { appConfig } from "@config/index";
import { logger } from "@utils/index";

// Redis 客户端实例
let redisClient: Redis | null = null;

/**
 * 创建 Redis 连接
 */
export function createRedisClient(): Redis {
  if (redisClient) {
    return redisClient;
  }

  const { host, port, password, db, keyPrefix } = appConfig.redis;

  redisClient = new Redis({
    host,
    port,
    password,
    db,
    keyPrefix,
    // 连接重试策略
    retryStrategy: (times: number) => {
      if (times > 3) {
        logger.error("Redis connection retry limit exceeded");
        return null; // 停止重试
      }
      const delay = Math.min(times * 1000, 5000);
      logger.warn(`Redis reconnecting in ${delay}ms (attempt ${times})`);
      return delay;
    },
    // 连接超时
    connectTimeout: 10000,
    // 启用离线队列
    enableOfflineQueue: true,
    // 自动重连
    lazyConnect: false,
  });

  // 连接成功
  redisClient.on("connect", () => {
    logger.info(`Redis connected to ${host}:${port}`);
  });

  // 连接就绪
  redisClient.on("ready", () => {
    logger.info("Redis ready");
  });

  // 连接错误
  redisClient.on("error", (error) => {
    logger.error("Redis error:", error);
  });

  // 连接关闭
  redisClient.on("close", () => {
    logger.warn("Redis connection closed");
  });

  // 重新连接
  redisClient.on("reconnecting", () => {
    logger.info("Redis reconnecting...");
  });

  return redisClient;
}

/**
 * 获取 Redis 客户端实例
 */
export function getRedisClient(): Redis {
  if (!redisClient) {
    return createRedisClient();
  }
  return redisClient;
}

/**
 * 关闭 Redis 连接
 */
export async function closeRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    logger.info("Redis connection closed");
  }
}

/**
 * 测试 Redis 连接
 */
export async function testRedisConnection(): Promise<boolean> {
  try {
    const client = getRedisClient();
    const result = await client.ping();
    return result === "PONG";
  } catch (error) {
    logger.error("Redis connection test failed:", error);
    return false;
  }
}

// 导出默认客户端
export default getRedisClient;
