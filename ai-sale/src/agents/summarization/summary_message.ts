import { RemoveMessage, SystemMessage } from "@langchain/core/messages";
import { ChatDeepSeek } from "@langchain/deepseek";
import { MemorySaver } from "@langchain/langgraph";
import {
  AIMessage,
  BaseMessage,
  createAgent,
  createMiddleware,
  HumanMessage,
} from "langchain";
import { z } from "zod";

const SummarySchema = z.object({
  user_goal: z.string().nullable().optional(),
  key_topics: z.array(z.string()).default([]),
  decisions: z.array(z.string()).default([]),
  open_questions: z.array(z.string()).default([]),
});

export type Summary = z.infer<typeof SummarySchema>;

const summaryMessageMiddleware = function (llm: ChatDeepSeek) {
  return createMiddleware({
    name: "summary_message_middleware",
    afterModel: async (state: { messages: BaseMessage[] }) => {
      const { messages } = state;
      const messageCount = 4;

      // 是否存在 summary_message
      const summaryMessage = messages.find(
        (msg) =>
          msg.type === "system" &&
          typeof msg.content === "string" &&
          msg.content.includes("SUMMARY_MESSAGE:"),
      );

      // 排除 summary 消息后计算
      const nonSummaryMessages = messages.filter((m) => m !== summaryMessage);

      if (nonSummaryMessages.length < 8) return {};

      let summaryStructure: Summary = {
        user_goal: null,
        key_topics: [],
        decisions: [],
        open_questions: [],
      };

      if (summaryMessage) {
        const summary = (summaryMessage.content as string)
          .replace("SUMMARY_MESSAGE:", "")
          .trim();
        try {
          summaryStructure = SummarySchema.parse(JSON.parse(summary));
        } catch {
          console.error("[summaryMiddleware] 解析已有 summary 失败");
        }
      }

      const recentMessages = nonSummaryMessages.slice(0, -messageCount);

      const messagesToRemove = [
        // 删除旧 summary
        ...(summaryMessage ? [summaryMessage] : []),
        // 删除已被汇总的消息（保留最近 messageCount 条）
        ...recentMessages,
      ];

      const summaryStructurePrompt = `
        你是一个「对话记忆更新器（Memory Updater）」。

        你的任务是：基于“已有 summary”和“新对话”，生成一个**更新后的 JSON**。

        ⚠️ 强约束（必须遵守）：
        - 只输出 JSON，禁止任何解释、注释、额外文本
        - 输出必须符合给定 Schema
        - 不要丢失已有信息（除非被明确推翻）
        - 不要编造信息（没有提到就不要新增）
        - 保持语义简洁、去重

        ------------------------
        【Schema】
        {
          "user_goal": string | null,
          "key_topics": string[],
          "decisions": string[],
          "open_questions": string[]
        }

        ------------------------
        【已有 summary】
        ${JSON.stringify(summaryStructure, null, 2)}

        ------------------------
        【新对话】
        ${recentMessages.map((m) => `- ${m.content}`).join("\n")}

        ------------------------
        【更新规则】

        1️⃣ user_goal：
        - 仅在用户目标“明确变化”时更新
        - 否则保持不变

        2️⃣ key_topics：
        - 提取新出现的重要主题
        - 去重（不要重复已有内容）
        - 保持短语级别（不要长句）

        3️⃣ decisions：
        - 仅记录“已经达成的决定”
        - 不要记录猜测或建议

        4️⃣ open_questions：
        - 记录尚未解决的问题
        - 如果问题已被解决，从列表中移除

        ------------------------
        【输出要求】

        - 必须是完整 JSON（不能是 partial）
        - 字段必须全部存在
        - 不允许输出 null 以外的非法类型
        - 不要改变字段名

        ------------------------
        【示例输出格式】
        {
          "user_goal": "优化 Agent memory 结构",
          "key_topics": ["LangChain middleware", "token 控制"],
          "decisions": ["使用 summary + RAG 架构"],
          "open_questions": ["如何避免 summary 漂移"]
        }
      `;

      const summaryMessageResult: AIMessage = await llm.invoke(
        summaryStructurePrompt,
      );

      let updatedSummary: Summary;
      try {
        // LLM 可能返回 ```json ... ``` 包裹的内容，需要提取
        let jsonStr = (summaryMessageResult.content as string).trim();
        const fenceMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (fenceMatch) {
          jsonStr = fenceMatch[1].trim();
        }
        updatedSummary = SummarySchema.parse(JSON.parse(jsonStr));
      } catch (e) {
        console.error("[summaryMiddleware] 解析 summary 失败:", e);
        return {};
      }

      return {
        messages: [
          ...messagesToRemove.map((m) => new RemoveMessage({ id: m.id! })),
          new SystemMessage({
            content: `SUMMARY_MESSAGE:${JSON.stringify(updatedSummary)}`,
          }),
        ],
      };
    },
  });
};

export class SummaryMessageAgent {
  private agent: ReturnType<typeof createAgent>;
  private model: ChatDeepSeek;
  private checkpointer: MemorySaver;
  private systemPrompt: string = "你是一个AI小助手";

  constructor() {
    this.checkpointer = new MemorySaver();
    this.model = new ChatDeepSeek({
      apiKey: process.env.DEEPSEEK_API_KEY,
      model: "deepseek-chat",
    });

    this.agent = createAgent({
      model: this.model,
      tools: [],
      middleware: [
        summaryMessageMiddleware(
          new ChatDeepSeek({
            apiKey: process.env.DEEPSEEK_API_KEY,
            model: "deepseek-chat",
          }),
        ),
      ],
      systemPrompt: this.systemPrompt,
      checkpointer: this.checkpointer,
    });
  }

  async ask(query: string, threadId: string) {
    const result = await this.agent.invoke(
      { messages: [new HumanMessage(query)] },
      { configurable: { thread_id: threadId } },
    );
    return result;
  }

  async getState(threadId: string) {
    return this.agent.getState({
      configurable: { thread_id: threadId },
    });
  }

  async getStateHistory(threadId: string) {
    const history = (this.agent as any).getStateHistory({
      configurable: { thread_id: threadId },
    });
    const snapshots = [];
    for await (const snapshot of history) {
      snapshots.push(snapshot);
    }
    return snapshots;
  }
}
