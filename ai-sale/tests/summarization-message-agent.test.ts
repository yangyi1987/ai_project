import { describe, it, expect } from "vitest";
import {
  SummarizationMessageAgent,
  logMessages,
} from "@/agents/summarization/summarization_message_agent";
import { randomUUID } from "crypto";

describe("SummarizationMessageAgent multi-turn conversation", () => {
  it(
    "should trigger summarization after messages exceed threshold",
    { timeout: 300_000 },
    async () => {
      // 使用低阈值方便测试：4 条消息或 200 tokens 即触发
      const agent = new SummarizationMessageAgent({
        maxMessages: 4,
        maxTokens: 200,
      });
      const threadId = randomUUID();

      // 多轮对话，故意设置不同话题
      const turns = [
        "你好，我叫小明，我是一名前端工程师，目前在北京工作",
        "我今天主要想了解一下你们公司的云计算产品，我们公司有大约50人的技术团队",
        "对了，我们目前的预算大概在每年20万左右，希望能找到性价比高的方案",
        "请问你们有没有针对初创企业的优惠？我们的公司成立才2年",
        "我想再了解一下技术支持方面的服务，我们需要7x24小时的技术支持",
      ];

      let summaryTriggered = false;

      for (const [i, input] of turns.entries()) {
        console.log(`\n${"#".repeat(60)}`);
        console.log(`### 第 ${i + 1} 轮对话 ###`);
        console.log(`用户输入: ${input}`);
        console.log(`${"#".repeat(60)}`);

        const result = await agent.ask(input, threadId);

        // 打印 agent 返回的 messages
        logMessages(`第 ${i + 1} 轮返回后的 messages`, result.messages);

        // 打印最后一条 AI 回复
        const lastAiMsg = [...result.messages]
          .reverse()
          .find((m: any) => m._getType?.() === "ai");
        if (lastAiMsg) {
          const content =
            typeof lastAiMsg.content === "string"
              ? lastAiMsg.content
              : JSON.stringify(lastAiMsg.content);
          console.log(
            `AI 回复: ${content.length > 200 ? content.slice(0, 200) + "..." : content}`,
          );
        }

        // 检查是否有 summary message
        const summaryMsg = result.messages.find(
          (m: any) =>
            m.type === "system" &&
            typeof m.content === "string" &&
            m.content.includes("SUMMARY_JSON:"),
        );
        if (summaryMsg) {
          summaryTriggered = true;
          console.log(
            `\n*** 检测到 SUMMARY 消息 ***\n${(summaryMsg as any).content}`,
          );
        }
      }

      console.log("\n\n========== 测试结果 ==========");
      console.log("汇总是否被触发:", summaryTriggered);

      expect(summaryTriggered).toBe(true);
    },
  );
});
