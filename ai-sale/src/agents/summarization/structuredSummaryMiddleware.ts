import { RemoveMessage, SystemMessage } from "@langchain/core/messages";
import { createMiddleware } from "langchain";
import { z } from "zod";

export const SummarySchema = z.object({
  user_goal: z.string().optional(),
  key_topics: z.array(z.string()).default([]),
  decisions: z.array(z.string()).default([]),
  open_questions: z.array(z.string()).default([]),
});

export type Summary = z.infer<typeof SummarySchema>;

export const structuredSummaryMiddleware = (llm: any) =>
  createMiddleware({
    name: "StructuredSummary",

    async afterModel(state) {
      const messages = state.messages;

      // 👉 找到已有 summary（如果有）
      const existingSummaryMsg = messages.find(
        (m: any) =>
          m._getType?.() === "system" && m.content?.includes("SUMMARY_JSON:"),
      );

      let existingSummary: Summary = {
        user_goal: "",
        key_topics: [],
        decisions: [],
        open_questions: [],
      };

      if (existingSummaryMsg) {
        try {
          const json = existingSummaryMsg.content.replace("SUMMARY_JSON:", "");
          existingSummary = SummarySchema.parse(JSON.parse(json));
        } catch (e) {}
      }

      // 👉 取最近对话（增量部分）
      const recentMessages = messages.slice(-6);

      const prompt = `
你是一个 memory 更新器，请严格输出 JSON（不要解释）：

已有 summary：
${JSON.stringify(existingSummary)}

新对话：
${recentMessages.map((m: any) => m.content).join("\n")}

要求：
1. 只更新变化部分
2. 保持 JSON 结构
3. 不要丢已有信息
`;

      const res = await llm.invoke(prompt);

      let newSummary: Summary;

      try {
        newSummary = SummarySchema.parse(JSON.parse(res.content));
      } catch (e) {
        return {}; // 失败就跳过更新
      }

      return {
        messages: [
          // 删除旧 summary
          ...(existingSummaryMsg
            ? [new RemoveMessage({ id: existingSummaryMsg.id })]
            : []),

          // 插入新 summary
          new SystemMessage({
            content: `SUMMARY_JSON:${JSON.stringify(newSummary)}`,
          }),
        ],
      };
    },
  });
