import Redis from "ioredis";
import { env } from "@/config/env.js";

let client: Redis | null = null;

export function getRedisClient(): Redis {
  if (!client) {
    client = new Redis(env.REDIS_URL);
  }
  return client;
}
