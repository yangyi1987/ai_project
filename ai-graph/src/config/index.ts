import { z } from 'zod';
import 'dotenv/config';

const envSchema = z.object({
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_API_BASE_URL: z.string().optional(),
  MODEL_NAME: z.string().default('gpt-4o-mini'),
  MODEL_TEMPERATURE: z.coerce.number().default(0.7),
});

export const config = envSchema.parse(process.env);

export type Config = z.infer<typeof envSchema>;
