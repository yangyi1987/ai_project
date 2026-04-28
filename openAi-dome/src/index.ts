import "dotenv/config";
import { Agent, run, Model, RunResult, tool } from "@openai/agents";
import {
  OpenAIChatCompletionsModel,
  OpenAIProvider,
} from "@openai/agents-openai";
import OpenAI from "openai";
import { z } from "zod";

// 定义用户上下文类型
interface UserInfo {
  name: string;
  userId: string;
}

// 定义工具的参数类型
interface WeatherArgs {
  city: string;
}

// 创建天气查询工具
const getWeather = tool({
  name: "get_weather",
  description: "获取指定城市的天气信息",
  parameters: z.object({
    city: z.string().describe("城市名称"),
  }),
  execute: async (args: WeatherArgs): Promise<string> => {
    // 模拟天气数据
    const weathers: Record<string, string> = {
      北京: "晴天，温度 25°C",
      上海: "多云，温度 28°C",
      深圳: "阴天，温度 30°C",
    };
    return weathers[args.city] || `抱歉，没有${args.city}的天气信息`;
  },
});

async function main(): Promise<void> {
  try {
    // 1. 初始化 OpenAI 客户端
    const client: OpenAI = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || "",
      baseURL: process.env.OPENAI_BASE_URL,
      timeout: 30000,
      maxRetries: 3,
    });

    // 2. 创建 Model Provider
    const provider: OpenAIProvider = new OpenAIProvider({ client });

    // 3. 创建模型
    const model: OpenAIChatCompletionsModel = new OpenAIChatCompletionsModel(
      "gpt-4o-mini",
      { provider },
    );

    // 4. 创建 Agent（带泛型类型）
    const agent: Agent<UserInfo> = new Agent<UserInfo>({
      name: "assistant",
      instructions:
        "你是一个有用的助手，能够回答用户的问题并提供天气查询服务。当前用户是 {{context.name}}。",
      model,
      tools: [getWeather],
    });

    // 5. 用户上下文
    const userInfo: UserInfo = {
      name: "张三",
      userId: "12345",
    };

    // 6. 运行 Agent - 使用字符串消息
    const result: RunResult = await run(
      agent,
      "你好！请介绍一下你自己，然后查询北京的天气。",
      { context: userInfo },
    );

    // 7. 输出结果
    console.log("=== Agent 响应 ===");
    console.log("输出:", result.output);
    console.log("\n=== 完整输出 ===");
    console.log(result.finalOutput);
  } catch (error) {
    console.error("发生错误:", error);
    process.exit(1);
  }
}

main();
