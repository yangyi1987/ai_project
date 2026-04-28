import { BaseMessage } from "@langchain/core/messages";
import { ChatDeepSeek } from "@langchain/deepseek";
import dotenv from "dotenv";
import { createMiddleware } from "langchain";
import { AgentBuiltInState } from "node_modules/langchain/dist/agents/runtime";

dotenv.config();

// Short Memory + Summary Memory + RAG + Event Log + Memory Orchestrator
export class ContextManager {
  private messages: BaseMessage[] = [];
  private windowMessageCount: number = 10;
  private windowMessageTokens: number = 4000;

  summarizeMemoryMessags() {
    return createMiddleware({
      name: "summary_memory",
      afterAgent: async (state: AgentBuiltInState) => {
        const { messages } = state;

        if (messages.length < this.windowMessageCount) return;

        const windowMessages = messages.slice(-this.windowMessageCount);

        // 找到 messages 中存在的总结消息
        const summaryMessage = messages.find(
          (msg) =>
            msg.type === "system" &&
            (msg.content as string).includes("summary_message: "),
        );

        const summaryMessageId: any = summaryMessage?.id;

        // 总结内容并输出结构化总结

        const model = new ChatDeepSeek({
          apiKey: process.env.DEEPSEEK_API_KEY,
        });

        const result = await model.invoke(windowMessages);
      },
    });
  }

  messageRAG() {}
}
