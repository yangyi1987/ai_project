import Redis from "ioredis";

let redisClient: Redis | null = null;

function getRedisConfig() {
  return {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: Number(process.env.REDIS_DB) || 0,
    keyPrefix: process.env.REDIS_KEY_PREFIX || "ai-rag:",
  };
}

export function createRedisClient(): Redis {
  if (redisClient) {
    return redisClient;
  }

  const { host, port, password, db, keyPrefix } = getRedisConfig();

  redisClient = new Redis({
    host,
    port,
    password,
    db,
    keyPrefix,
    retryStrategy: (times: number) => {
      if (times > 3) {
        console.error("[redis] connection retry limit exceeded");
        return null;
      }
      const delay = Math.min(times * 1000, 5000);
      console.warn(`[redis] reconnecting in ${delay}ms (attempt ${times})`);
      return delay;
    },
    connectTimeout: 10000,
    enableOfflineQueue: true,
    lazyConnect: false,
  });

  redisClient.on("connect", () => {
    console.log(`[redis] connected to ${host}:${port}`);
  });

  redisClient.on("ready", () => {
    console.log("[redis] ready");
  });

  redisClient.on("error", (error) => {
    console.error("[redis] error:", error);
  });

  redisClient.on("close", () => {
    console.warn("[redis] connection closed");
  });

  redisClient.on("reconnecting", () => {
    console.log("[redis] reconnecting...");
  });

  return redisClient;
}

export function getRedisClient(): Redis {
  if (!redisClient) {
    return createRedisClient();
  }
  return redisClient;
}

export async function closeRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    console.log("[redis] connection closed");
  }
}

export default getRedisClient;
