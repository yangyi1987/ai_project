import "dotenv/config";

import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { BM25Retriever } from "@langchain/community/retrievers/bm25";
import { Document } from "@langchain/core/documents";
import {
  AIMessage,
  AIMessageChunk,
  BaseMessage,
  HumanMessage,
} from "@langchain/core/messages";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { Tool } from "@langchain/core/tools";
import { ChatDeepSeek } from "@langchain/deepseek";
import { BaseCheckpointSaver } from "@langchain/langgraph";
import {
  AgentMiddleware,
  createAgent,
  summarizationMiddleware,
} from "langchain";

import getRedisClient from "@db/redis/index.js";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { createSessionId } from "@utils/sessionId.js";
import createBM25Retriever from "./bm25.js";
import createVectorstore from "./vectorstore.js";

import { Reranker } from "./reranker.js";

const TXT_FILES = ["txt1.txt", "txt2.txt"].map(
  (f) => new URL(f, import.meta.url).pathname,
);

const HISTORY_TTL = 60 * 60 * 24; // 24h

export interface RagAgentConfig {
  sessionId?: string;
  modelName?: string;
  checkpointer?: BaseCheckpointSaver;
  tools?: Tool[];
  middleware?: readonly AgentMiddleware[];
}

export interface AskResult {
  answer: string;
  context: string;
}

export class RagAgent {
  private model: ChatDeepSeek;
  private vectorstore!: MemoryVectorStore;
  private bm25Retriever!: BM25Retriever;
  private checkpointer: any;
  private tools: Tool[];
  private promptTemplate: ChatPromptTemplate;
  private sessionId: string;
  private agent: ReturnType<typeof createAgent>;
  private middleware: readonly AgentMiddleware[];
  private reranker!: Reranker;

  private constructor(config: RagAgentConfig) {
    this.sessionId = config.sessionId || createSessionId("rag");

    this.model = new ChatDeepSeek({
      apiKey: process.env.DEEPSEEK_API_KEY,
      model: config.modelName || "deepseek-chat",
      temperature: 0.7,
      timeout: 60000,
    });

    // this.checkpointer = config.checkpointer || new MemorySaver();
    const DB_URI =
      process.env.DATABASE_URL ||
      "postgresql://postgres:postgres@localhost:5432/postgres?sslmode=disable";

    this.checkpointer = PostgresSaver.fromConnString(DB_URI);
    this.tools = config.tools || [];
    this.middleware = config.middleware || [
      summarizationMiddleware({
        model: new ChatDeepSeek({
          apiKey: process.env.DEEPSEEK_API_KEY,
          model: "deepseek-chat",
        }),
        trigger: { tokens: 4000 },
        keep: { messages: 10 },
      }),
    ];

    this.agent = createAgent({
      name: "RagAgent",
      model: this.model,
      tools: this.tools,
      checkpointer: this.checkpointer,
      middleware: this.middleware,
      description: "这是一个 Rag Agent",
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
    await this.checkpointer.setup();

    const docs: Document[] = [];

    for (const file of TXT_FILES) {
      const loader = new TextLoader(file);
      docs.push(...(await loader.load()));
    }
    const texts = docs.map((d) => d.pageContent);

    this.vectorstore = await createVectorstore({ texts });
    this.bm25Retriever = await createBM25Retriever({ texts });
    this.reranker = new Reranker();
  }

  private async queryVectorstore(query: string): Promise<string[]> {
    const results: Document[] = await this.vectorstore.similaritySearch(
      query,
      5,
    );
    return results.map((doc) => doc.pageContent);
  }

  private async queryBM25(query: string): Promise<string[]> {
    const results: Document[] = await this.bm25Retriever.invoke(query);
    return results.map((doc) => doc.pageContent);
  }

  private redisKey(): string {
    return `history:${this.sessionId}`;
  }

  private async saveHistoryToRedis(messages: BaseMessage[]): Promise<void> {
    try {
      const redis = getRedisClient();
      const serialized = messages.map((msg) => ({
        type: msg._getType(),
        content:
          typeof msg.content === "string"
            ? msg.content
            : JSON.stringify(msg.content),
      }));
      await redis.set(
        this.redisKey(),
        JSON.stringify(serialized),
        "EX",
        HISTORY_TTL,
      );
    } catch (error) {
      console.error("[rag-agent] save history to redis failed:", error);
    }
  }

  async hybridRetrieve(query: string) {
    const [vectorResult, bm25Result] = await Promise.all([
      this.queryVectorstore(query),
      this.queryBM25(query),
    ]);

    const allDocs = [...vectorResult, ...bm25Result];
    return allDocs;
  }

  async rerank(query: string, docs: string[]): Promise<string[]> {
    const result = await this.reranker.rerank({
      query: query,
      documents: docs,
      topN: 3,
      model: "qwen3-rerank",
      return_documents: true,
    });

    const { results } = result;

    const ducs_list: string[] = results.map((item) => item.document.text);

    return ducs_list;
  }

  async ask(question: string): Promise<AskResult> {
    const docs: string[] = await this.hybridRetrieve(question);
    const rerank_docs: any = await this.rerank(question, docs);

    const context = rerank_docs.join("\n");
    const formattedMessage = rerank_docs.length
      ? await this.promptTemplate.format({
          context,
          question,
        })
      : question;

    const result = await this.agent.invoke(
      { messages: [new HumanMessage({ content: formattedMessage })] },
      { configurable: { thread_id: this.sessionId } },
    );

    const lastMessage = result.messages[
      result.messages.length - 1
    ] as AIMessage;
    const answer =
      typeof lastMessage.content === "string"
        ? lastMessage.content
        : JSON.stringify(lastMessage.content);

    // Save history to Redis
    await this.saveHistoryToRedis(result.messages);

    return { answer, context };
  }

  async *askStream(
    question: string,
    signal?: AbortSignal,
  ): AsyncGenerator<string, void, void> {
    const docs: string[] = await this.hybridRetrieve(question);
    const rerank_docs: string[] = await this.rerank(question, docs);

    const context = rerank_docs.join("\n");
    const formattedMessage = rerank_docs.length
      ? await this.promptTemplate.format({ context, question })
      : question;

    const stream = await this.agent.stream(
      { messages: [new HumanMessage({ content: formattedMessage })] },
      {
        configurable: { thread_id: this.sessionId },
        streamMode: "messages",
        signal,
      },
    );

    let fullAnswer = "";
    for await (const [message] of stream) {
      if (
        message instanceof AIMessageChunk &&
        typeof message.content === "string" &&
        message.content
      ) {
        fullAnswer += message.content;
        yield message.content;
      }
    }

    await this.saveHistoryToRedis([
      new HumanMessage(formattedMessage),
      new AIMessage(fullAnswer),
    ]);
  }

  getSessionId(): string {
    return this.sessionId;
  }

  getCheckpointer(): BaseCheckpointSaver {
    return this.checkpointer;
  }

  static async create(config: RagAgentConfig = {}): Promise<RagAgent> {
    const instance = new RagAgent(config);
    await instance.init();
    return instance;
  }
}
