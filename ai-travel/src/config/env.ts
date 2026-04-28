import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  DEEPSEEK_API_KEY: z.string().min(1),
  DEEPSEEK_MODEL: z
    .enum(["deepseek-reasoner", "deepseek-chat", "deepseek-v4-flash"])
    .default("deepseek-chat"),
  DEEPSEEK_BASE_URL: z.string().default("https://api.deepseek.com"),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z
    .string()
    .default("postgresql://postgres:postgres@localhost:5432/ai_travel"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  TAVILY_API_KEY: z.string().min(1),
  AMAP_KEY: z.string().min(1),
  DASHSCOPE_API_KEY: z.string().optional(),
  QWEN_MODEL: z.string().default("qwen-plus"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Invalid environment variables:",
    parsed.error.flatten().fieldErrors,
  );
  process.exit(1);
}

export const env = parsed.data;
