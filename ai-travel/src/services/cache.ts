import { getRedisClient } from "@/services/redis.js";
import { createHash } from "crypto";

const PREFIX = "travel:cache:";
const DEFAULT_TTL = 300;

export async function getCached(key: string): Promise<string | null> {
  const client = getRedisClient();
  return client.get(`${PREFIX}${key}`);
}

export async function setCache(
  key: string,
  value: string,
  ttl = DEFAULT_TTL
): Promise<void> {
  const client = getRedisClient();
  await client.set(`${PREFIX}${key}`, value, "EX", ttl);
}

export function makeCacheKey(input: string): string {
  return createHash("md5").update(input).digest("hex");
}
