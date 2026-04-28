import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { Document } from "@langchain/core/documents";
import { AIMessage, BaseMessage, HumanMessage } from "@langchain/core/messages";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { Tool } from "@langchain/core/tools";
import { ChatDeepSeek } from "@langchain/deepseek";
import { BaseCheckpointSaver, MemorySaver } from "@langchain/langgraph";
import {
  AgentMiddleware,
  createAgent,
  summarizationMiddleware,
} from "langchain";
import createVectorstore from "./createVectorstore";

import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

export interface IRagAgentConfig {
  modelName?: string;
  checkpointer?: BaseCheckpointSaver;
  tools?: Tool[];
}

export interface IAskResult {
  answer: string;
  context: string;
}

export class RagAgent {
  private model: ChatDeepSeek;
  private vectorstore!: MemoryVectorStore;
  private checkpointer: BaseCheckpointSaver;
  private tools: Tool[];
  private modelName: string;
  private promptTemplate: ChatPromptTemplate;
  private messageHistory: BaseMessage[] = [];
  private sessionId: string;
  private agent: ReturnType<typeof createAgent>;
  private middleware: readonly AgentMiddleware[] = [
    summarizationMiddleware({
      model: new ChatDeepSeek({
        apiKey: process.env.DEEPSEEK_API_KEY,
        model: "deepseek-chat",
      }),
      trigger: { tokens: 4000 },
      keep: { messages: 10 },
    }),
  ];

  private constructor(config: IRagAgentConfig) {
    this.modelName = config.modelName || "deepseek-chat";
    this.model = new ChatDeepSeek({
      apiKey: process.env.DEEPSEEK_API_KEY,
      modelName: this.modelName,
    });
    this.checkpointer = config.checkpointer || new MemorySaver();
    this.tools = config.tools || [];
    this.sessionId = `session-${Date.now()}`;
    this.agent = createAgent({
      checkpointer: this.checkpointer,
      tools: this.tools,
      model: this.model,
      middleware: this.middleware,
    });

    this.promptTemplate = ChatPromptTemplate.fromTemplate(
      `请根据下面提供的上下文信息来回答问题。
请确保你的回答完全基于这些上下文。
如果上下文中没有足够的信息来回答问题，请直接告知："抱歉，我无法根据提供的上下文找到相关信息来回答此问题。"

上下文:
{context}

问题: {question}

回答:`,
    );
  }

  private async init(): Promise<void> {
    this.vectorstore = await createVectorstore({ text: "" });
  }

  private async queryVectorstore(
    query: string,
  ): Promise<{ context: string; messageContentList: string[] }> {
    const results: Document[] = await this.vectorstore.similaritySearch(
      query,
      5,
    );
    const context: string = results.map((doc) => doc.pageContent).join("\n\n");
    const messageContentList = results.map((item) => item.pageContent);
    return { context, messageContentList };
  }
  async reRankContext(
    query: string,
    messageContentList: string[],
  ): Promise<string[]> {
    const prompt = `你是一个内容理解大师，请理解用户的问题，从下面的 content 列表中找到和问题最相关的 2 条内容。
  请以 JSON 格式返回，格式为：{"contentList": ["内容1", "内容2"]}

  用户问题：
  ${query}

  content 列表：
  ${messageContentList.map((c, i) => `[${i + 1}] ${c}`).join("\n\n")}`;

    const structuredModel = this.model.withStructuredOutput(
      z.object({ contentList: z.array(z.string()) }),
    );
    const result = await structuredModel.invoke(prompt);
    return result.contentList;
  }

  async ask(question: string): Promise<IAskResult> {
    const { context, messageContentList } =
      await this.queryVectorstore(question);

    const rerankedContentList = await this.reRankContext(
      question,
      messageContentList,
    );
    const rerankedContext = rerankedContentList.join("\n\n");

    console.log("rerankedContext", rerankedContext);

    const messages = await this.promptTemplate.format({ context, question });

    const result = await this.agent.invoke(
      { messages: [new HumanMessage({ content: messages })] },
      { configurable: { thread_id: this.sessionId } },
    );

    const lastMessage = result.messages[
      result.messages.length - 1
    ] as AIMessage;
    const answer =
      typeof lastMessage.content === "string"
        ? lastMessage.content
        : JSON.stringify(lastMessage.content);

    return { answer, context };
  }

  getModel(): ChatDeepSeek {
    return this.model;
  }

  getVectorstore(): MemoryVectorStore {
    return this.vectorstore;
  }

  getCheckpointer(): BaseCheckpointSaver {
    return this.checkpointer;
  }

  getAgent(): ReturnType<typeof createAgent> {
    return this.agent;
  }

  getMessageHistory(): BaseMessage[] {
    return this.messageHistory;
  }

  getSessionId(): string {
    return this.sessionId;
  }

  clearHistory(): void {
    this.messageHistory = [];
  }

  static async create(config: IRagAgentConfig = {}): Promise<RagAgent> {
    const instance = new RagAgent(config);
    await instance.init();
    return instance;
  }
}
