import { config } from "dotenv";
import { z } from "zod";

// 加载环境变量
config();

// 配置 Schema
const configSchema = z.object({
  openai: z.object({
    apiKey: z.string().min(1, "OPENAI_API_KEY is required"),
    baseUrl: z.string().url().optional(),
    modelName: z.string().default("gpt-4o-mini"),
    temperature: z.number().min(0).max(2).default(0.7),
  }),
  mongodb: z.object({
    uri: z.string().min(1, "MONGODB_URI is required"),
    dbName: z.string().default("ai-sale"),
  }),
  redis: z.object({
    host: z.string().default("localhost"),
    port: z.number().min(1).max(65535).default(6379),
    password: z.string().optional(),
    db: z.number().min(0).max(15).default(0),
    keyPrefix: z.string().default("ai-sale:"),
  }),
  app: z.object({
    nodeEnv: z
      .enum(["development", "production", "test"])
      .default("development"),
    logLevel: z.enum(["debug", "info", "warn", "error"]).default("info"),
  }),
});

// 解析并验证配置
const rawConfig = {
  openai: {
    apiKey: process.env.OPENAI_API_KEY || "",
    baseUrl: process.env.OPENAI_API_BASE_URL,
    modelName: process.env.MODEL_NAME || "gpt-4o-mini",
    temperature: parseFloat(process.env.MODEL_TEMPERATURE || "0.7"),
  },
  mongodb: {
    uri: process.env.MONGODB_URI || "mongodb://localhost:27017",
    dbName: process.env.MONGODB_DB_NAME || "ai-sale",
  },
  redis: {
    host: process.env.REDIS_HOST || "localhost",
    port: parseInt(process.env.REDIS_PORT || "6379", 10),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || "0", 10),
    keyPrefix: process.env.REDIS_KEY_PREFIX || "ai-sale:",
  },
  app: {
    nodeEnv: process.env.NODE_ENV || "development",
    logLevel: process.env.LOG_LEVEL || "info",
  },
};

export const appConfig = configSchema.parse(rawConfig);

export type AppConfig = z.infer<typeof configSchema>;
