import { RemoveMessage } from "@langchain/core/messages";
import { ChatDeepSeek } from "@langchain/deepseek";
import { MemorySaver } from "@langchain/langgraph";
import dotenv from "dotenv";
import {
  AIMessage,
  BaseMessage,
  createAgent,
  createMiddleware,
  HumanMessage,
  SystemMessage,
  type AgentMiddleware,
} from "langchain";

import z from "zod";

dotenv.config();

const SummarySchema = z.object({
  user_goal: z.string().optional(),
  key_topics: z.array(z.string()).default([]),
  decisions: z.array(z.string()).default([]),
  open_questions: z.array(z.string()).default([]),
});

export type Summary = z.infer<typeof SummarySchema>;

/** 粗略估算消息的 token 数（中文约 1.5 字/token，英文约 4 字符/token） */
const estimateTokens = (text: string): number => {
  if (!text || typeof text !== "string") return 0;
  const chineseChars = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  const otherChars = text.length - chineseChars;
  return Math.ceil(chineseChars / 1.5 + otherChars / 4);
};

interface SummaryTriggerConfig {
  /** 消息条数阈值，超过此数量触发汇总（默认 10） */
  maxMessages: number;
  /** token 数阈值，超过此数量触发汇总（默认 4000） */
  maxTokens: number;
}

const DEFAULT_TRIGGER_CONFIG: SummaryTriggerConfig = {
  maxMessages: 10,
  maxTokens: 4000,
};

/** 打印 messages 列表到控制台 */
export const logMessages = (label: string, messages: BaseMessage[]) => {
  console.log(`\n===== ${label} (共 ${messages.length} 条) =====`);
  for (const [i, m] of messages.entries()) {
    const role = m._getType?.() ?? m.type ?? "unknown";
    const content =
      typeof m.content === "string" ? m.content : JSON.stringify(m.content);
    const preview =
      content.length > 120 ? content.slice(0, 120) + "..." : content;
    console.log(`  [${i}] ${role}: ${preview}`);
  }
  console.log("=".repeat(50));
};

const structuredSummaryMessages = (
  llm: ChatDeepSeek,
  config: Partial<SummaryTriggerConfig> = {},
) => {
  const { maxMessages, maxTokens } = { ...DEFAULT_TRIGGER_CONFIG, ...config };

  return createMiddleware({
    name: "structuredSummaryMiddleware",
    afterModel: async (state: { messages: BaseMessage[] }) => {
      const { messages } = state;

      // 打印当前 messages 状态
      logMessages("beforeModel 收到的 messages", messages);

      // ── 触发条件检查 ──
      const nonSummaryMessages = messages.filter(
        (m) =>
          !(
            m.type === "system" &&
            typeof m.content === "string" &&
            m.content.includes("SUMMARY_JSON:")
          ),
      );

      const totalTokens = nonSummaryMessages.reduce(
        (sum, m) => sum + estimateTokens(String(m.content ?? "")),
        0,
      );

      console.log(
        `[trigger check] nonSummary: ${nonSummaryMessages.length}/${maxMessages}, tokens: ~${totalTokens}/${maxTokens}`,
      );

      if (
        nonSummaryMessages.length <= maxMessages &&
        totalTokens <= maxTokens
      ) {
        console.log("[trigger check] 未达阈值，跳过汇总\n");
        return {};
      }

      console.log(
        `[structuredSummary] 触发汇总 — messages: ${nonSummaryMessages.length}/${maxMessages}, tokens: ~${totalTokens}/${maxTokens}`,
      );

      const structuredSummaryMessage = messages.find(
        (message) =>
          message.type === "system" &&
          message.content &&
          typeof message.content === "string" &&
          message.content.includes("SUMMARY_JSON:"),
      );

      let existingSummary: Summary = {
        user_goal: "",
        key_topics: [],
        decisions: [],
        open_questions: [],
      };

      if (structuredSummaryMessage) {
        const summaryJson = (structuredSummaryMessage.content as string)
          .replace("SUMMARY_JSON:", "")
          .trim();
        const parsed = SummarySchema.parse(JSON.parse(summaryJson));
        console.log("[structuredSummary] 已有 summary:", parsed);
        existingSummary = parsed;
      }

      const recentMessages: BaseMessage[] = messages.slice(-4);

      const prompt = `
你是一个 memory 更新器，请严格输出 JSON（不要解释）：

已有 summary：
${JSON.stringify(existingSummary)}

新对话：
${recentMessages.map((m) => m.content).join("\n")}

要求：
1. 只更新变化部分
2. 保持 JSON 结构
3. 不要丢已有信息
`;

      const res: AIMessage = await llm.invoke(prompt);

      let newSummary: Summary;

      try {
        // DeepSeek 可能返回 ```json ... ``` 包裹的内容，需要提取
        let jsonStr = (res.content as string).trim();
        const fenceMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (fenceMatch) {
          jsonStr = fenceMatch[1].trim();
        }
        newSummary = SummarySchema.parse(JSON.parse(jsonStr));
      } catch (e) {
        console.error("[structuredSummary] 解析 summary 失败:", e);
        return {};
      }

      console.log("[structuredSummary] 新 summary:", newSummary);

      return {
        messages: [
          // 删除旧 summary
          ...(structuredSummaryMessage
            ? [new RemoveMessage({ id: structuredSummaryMessage.id! })]
            : []),
          // 删除已被汇总的消息（保留最近 4 条 + 新 summary）
          ...nonSummaryMessages
            .slice(0, -4)
            .map((m) => new RemoveMessage({ id: m.id! })),
          // 插入新 summary
          new SystemMessage({
            content: `SUMMARY_JSON:${JSON.stringify(newSummary)}`,
          }),
        ],
      };
    },
  });
};

export class SummarizationMessageAgent {
  private agent: ReturnType<typeof createAgent>;
  private model: ChatDeepSeek;
  private middleware: AgentMiddleware[];
  private checkpointer: MemorySaver;

  constructor(config?: Partial<SummaryTriggerConfig>) {
    this.model = new ChatDeepSeek({
      apiKey: process.env.DEEPSEEK_API_KEY,
      model: "deepseek-chat",
    });
    this.checkpointer = new MemorySaver();
    this.middleware = [
      structuredSummaryMessages(
        new ChatDeepSeek({
          apiKey: process.env.DEEPSEEK_API_KEY,
          model: "deepseek-chat",
        }),
        config,
      ),
    ];
    this.agent = createAgent({
      tools: [],
      middleware: this.middleware,
      model: this.model,
      checkpointer: this.checkpointer,
    });
  }

  async ask(input: string, threadId: string) {
    const result = await this.agent.invoke(
      { messages: [new HumanMessage(input)] },
      { configurable: { thread_id: threadId } },
    );
    return result;
  }
}
