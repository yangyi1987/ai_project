import { ChatDeepSeek } from "@langchain/deepseek";
import { createAgent } from "langchain";
import { z } from "zod";

const IntentionSchema = z.object({
  isNovelRelated: z
    .boolean()
    .describe(
      "用户问题是否涉及小说、故事、文学内容（如剧情、角色、章节、小说推荐、小说创作等）",
    ),
});

type IntentionResult = z.infer<typeof IntentionSchema>;

class IntentionAgent {
  private agent: ReturnType<typeof createAgent>;
  private systemPrompt: string = `你是一个意图识别助手。你的任务是判断用户的问题是否与小说、故事或文学内容相关。

以下情况属于"相关"：
- 询问小说/故事的剧情、角色、世界观
- 询问某部小说的内容、章节、情节发展
- 要求推荐小说或类似故事
- 讨论小说中的人物关系、主题、写作手法
- 与网络小说、连载小说、短篇故事等相关的问题

以下情况属于"不相关"：
- 询问编程、技术问题
- 日常闲聊、天气、新闻等
- 数学、科学、历史等知识性问题（除非以小说/故事为载体）
- 购物、旅游、美食等生活类问题

请仅根据用户问题内容进行判断，返回布尔值。`;

  constructor() {
    const model = new ChatDeepSeek({
      model: "deepseek-chat",
      apiKey: process.env.DEEPSEEK_API_KEY,
      temperature: 0,
    });

    this.agent = createAgent({
      name: "IntentionAgent",
      model: model,
      tools: [],
      middleware: [],
      description: "意图识别 Agent，判断用户问题是否涉及小说/故事内容",
      systemPrompt: this.systemPrompt,
      responseFormat: IntentionSchema,
    });
  }

  async ask(query: string): Promise<IntentionResult> {
    const result = await this.agent.invoke({ input: query });
    return result.output;
  }
}

export default IntentionAgent;
