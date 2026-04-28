import * as readline from "readline";
import { createSessionId } from "@/core";
import { ChatDeepSeek, ChatDeepSeekInput } from "@langchain/deepseek";
import { createAgent } from "langchain";
import { MemorySaver } from "@langchain/langgraph";
import dotenv from "dotenv";
import { salesPrompt } from "@/prompts/销售";

dotenv.config();

const agentMap = new Map<string, ReturnType<typeof createAgent>>();
const sessionId: string = createSessionId();

const deepseekConfig: ChatDeepSeekInput = {
  apiKey: process.env.DEEPSEEK_API_KEY,
  model: "deepseek-reasoner",
  temperature: 0,
  timeout: 60000,
};

let agent: ReturnType<typeof createAgent> | null = null;
const tools: any = [];
const systemPrompt: string = salesPrompt;

if (!agentMap.has(sessionId)) {
  const model: ChatDeepSeek = new ChatDeepSeek(deepseekConfig);
  const checkpointer: MemorySaver = new MemorySaver();
  agent = createAgent({
    model,
    tools,
    systemPrompt,
    checkpointer: checkpointer,
    middleware: [],
  });
  agentMap.set(sessionId, agent);
}

// 创建 readline 接口
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// 提示用户输入
function prompt(question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
}

// 主对话循环
async function chat() {
  console.log("🤖 AI Agent 已启动！输入 'exit' 或 'quit' 退出对话\n");

  while (true) {
    try {
      const userInput = await prompt("你: ");

      // 检查退出命令
      const trimmedInput = userInput.trim().toLowerCase();
      if (trimmedInput === "exit" || trimmedInput === "quit") {
        console.log("\n👋 再见！");
        rl.close();
        break;
      }

      // 跳过空输入
      if (!userInput.trim()) {
        continue;
      }

      // 调用 agent
      console.log("\n思考中...\n");

      const response = await agent?.invoke(
        { messages: [{ role: "user", content: userInput }] },
        { configurable: { thread_id: sessionId } },
      );

      // 输出响应
      const lastMessage = response?.messages?.[response.messages.length - 1];
      if (lastMessage && "content" in lastMessage) {
        console.log(`AI: ${lastMessage.content}\n`);
      }
    } catch (error) {
      console.error("发生错误:", error);
      console.log("");
    }
  }
}

// 启动对话
chat().catch(console.error);
