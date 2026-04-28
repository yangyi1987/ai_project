import { env } from "@/config/env.js";
import { ChatOpenAI } from "@langchain/openai";

export function createLLM(): ChatOpenAI {
  // return new ChatDeepSeek({
  //   model: env.DEEPSEEK_MODEL,
  //   apiKey: env.DEEPSEEK_API_KEY,
  //   temperature: 0.5,
  //   configuration: {
  //     thinking: "disabled",
  //   },
  // });
  return new ChatOpenAI({
    model: env.DEEPSEEK_MODEL,
    apiKey: env.DEEPSEEK_API_KEY,
    temperature: 0.5,
    configuration: {
      baseURL: env.DEEPSEEK_BASE_URL,
    },
  });
}

export function createQwenLLM(): ChatOpenAI {
  return new ChatOpenAI({
    model: env.QWEN_MODEL,
    apiKey: env.DASHSCOPE_API_KEY,
    configuration: {
      baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    },
    temperature: 0.7,
  });
}
