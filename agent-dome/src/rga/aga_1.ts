import dotenv from "dotenv";
import { createReactAgent, AgentExecutor } from "langchain/agents";
import { ChatAlibabaTongyi } from "@langchain/community/chat_models/alibaba_tongyi";
import { PromptTemplate } from "@langchain/core/prompts";
import { DynamicStructuredTool } from "langchain/tools";
import { z } from "zod";
import * as process from "node:process";
import { Document } from "langchain/document";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { Chroma } from "@langchain/community/vectorstores/chroma";
import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";
import { TextLoader } from "langchain/document_loaders/fs/text";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { TavilySearch } from "@langchain/tavily";
import MemoryManage from "./memoryManage.js";

dotenv.config();

class RAGManager {
  private vectorStore: Chroma | null = null;
  private retriever: any = null;
  private docs_splits: Document[] = [];

  constructor() {}

  async initializeDocumentStore(documents: Document[] = []): Promise<void> {
    try {
      if (documents.length === 0) {
        documents = await this.loadDefaultDocuments();
      }

      const text_splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 500,
        chunkOverlap: 50,
      });

      this.docs_splits = await text_splitter.splitDocuments(documents);

      const embeddings = new AlibabaTongyiEmbeddings({
        apiKey: process.env.TONGYI_API_KEY,
        modelName: "multimodal-embedding-v1",
      });

      this.vectorStore = await Chroma.fromDocuments(
        this.docs_splits,
        embeddings,
        {
          collectionName: "rag-documents",
        },
      );

      this.retriever = this.vectorStore.asRetriever({ k: 4 });

      console.log("Document store initialized successfully");
    } catch (error) {
      console.error("Failed to initialize document store:", error);
      throw error;
    }
  }

  async loadDefaultDocuments(): Promise<Document[]> {
    const docs_paths = [
      "./data/company_info.txt",
      "./data/products.txt",
      "./data/services.txt",
      "./data/policy.txt",
    ];

    const documents: Document[] = [];

    for (const path of docs_paths) {
      try {
        if (path.endsWith(".txt")) {
          const loader = new TextLoader(path);
          const docs = await loader.load();
          documents.push(...docs);
        } else if (path.endsWith(".pdf")) {
          const loader = new PDFLoader(path);
          const docs = await loader.load();
          documents.push(...docs);
        }
      } catch (error) {
        console.warn(`无法加载文档 ${path}:`, error);
      }
    }

    return documents;
  }

  async addDocument(document: Document): Promise<void> {
    if (!this.vectorStore) {
      await this.initializeDocumentStore([document]);
      return;
    }

    this.docs_splits.push(document);

    const embeddings = new AlibabaTongyiEmbeddings({
      apiKey: process.env.TONGYI_API_KEY,
    });

    this.vectorStore = await Chroma.fromDocuments(
      this.docs_splits,
      embeddings,
      {
        collectionName: "rag-documents",
      },
    );

    this.retriever = this.vectorStore.asRetriever({ k: 4 });
  }

  async searchDocuments(query: string): Promise<Document[]> {
    if (!this.retriever) {
      throw new Error("Document store not initialized");
    }

    const results = await this.retriever.invoke(query);
    return results;
  }

  getRetriever(): any {
    if (!this.retriever) {
      throw new Error("Document store not initialized");
    }
    return this.retriever;
  }
}

class RAGAgent {
  private tools: any[] = [];
  private memory: MemoryManage;
  private agentExecutor: AgentExecutor | null = null;
  private llm: ChatAlibabaTongyi;
  private ragManager: RAGManager;

  constructor() {
    this.llm = this.createLLM();
    this.ragManager = new RAGManager();
    this.memory = MemoryManage.getInstance("chat_history");
  }

  createLLM(): ChatAlibabaTongyi {
    return new ChatAlibabaTongyi({
      model: "qwen-plus",
      apiKey: process.env.TONGYI_API_KEY,
      temperature: 0.1,
    });
  }

  async initialize(): Promise<void> {
    try {
      await this.ragManager.initializeDocumentStore();
      this.tools = await this.createTools();
      await this.initAgentExecutor();
    } catch (error) {
      console.error("Failed to initialize RAG Agent:", error);
      throw error;
    }
  }

  createCustomerServicePrompt(): PromptTemplate {
    const template = `你是一位专业的AI客服助手，负责回答用户关于公司业务的问题。你的角色特点：

1. 专业友好：始终使用礼貌、专业的语言
2. 准确回答：严格基于公司知识库内容回答问题
3. 主动帮助：主动询问用户是否需要其他帮助
4. 遇到不确定时：如果无法从知识库找到答案，礼貌说明并建议联系人工客服

公司知识库包含以下信息：
- 公司基本信息和介绍
- 产品详情和功能
- 服务内容和流程
- 政策和条款

回答原则：
- 优先使用公司知识库中的信息
- 回答要准确、简洁、易懂
- 保持专业且友好的语气
- 避免提供知识库以外的信息

Available tools:
{tools}

Tool names: {tool_names}

Use the following format:

Question: the input question you must answer
Thought: you should always think about what to do
Action: the action to take, should be one of [{tool_names}]
Action Input: the input to the action
Observation: the result of the action
... (this Thought/Action/Action Input/Observation can repeat N times)
Thought: I now know the final answer
Final Answer: the final answer to the original input question

Chat History:
{chat_history}

Question: {input}
Thought: {agent_scratchpad}`;

    return PromptTemplate.fromTemplate(template);
  }

  async initAgentExecutor(): Promise<void> {
    try {
      const prompt = this.createCustomerServicePrompt();
      const agent = await createReactAgent({
        llm: this.llm,
        prompt: prompt,
        tools: this.tools,
      });
      this.agentExecutor = new AgentExecutor({
        agent,
        tools: this.tools,
        maxIterations: 20,
        returnIntermediateSteps: true,
        verbose: true,
      });
    } catch (error) {
      console.error("创建AgentExecutor失败:", error);
      throw error;
    }
  }

  async createTools(): Promise<DynamicStructuredTool[]> {
    const tools: DynamicStructuredTool[] = [];

    const tavily = new TavilySearch({
      maxResults: 5,
      tavilyApiKey: process.env.TAVILY_API_KEY,
    });

    const webSearchTool = new DynamicStructuredTool({
      name: "industry_news_search",
      description: "搜索行业动态和最新资讯，用于回答用户关于行业趋势的问题",
      schema: z.string().min(1, "查询不能为空").describe("行业新闻搜索查询"),
      func: async (input: any): Promise<string> => {
        try {
          const res = await tavily.invoke({ query: input });
          return typeof res === "string" ? res : JSON.stringify(res);
        } catch (e) {
          return "抱歉，暂时无法获取最新资讯，建议您关注官方网站或联系客服了解最新情况。";
        }
      },
    });

    const ragSearchTool = new DynamicStructuredTool({
      name: "company_knowledge_search",
      description: "搜索公司知识库中的产品、服务、政策等信息",
      schema: z.string().min(1, "查询不能为空").describe("公司业务相关查询"),
      func: async (input: any): Promise<string> => {
        try {
          const results = await this.ragManager.searchDocuments(input);
          if (results.length === 0) {
            return "很抱歉，我在知识库中没有找到相关信息。建议您联系人工客服获取更详细的信息。";
          }

          let context = "检索到的相关信息：\n";
          results.forEach((doc, index) => {
            context += `信息${index + 1}:\n${doc.pageContent}\n\n`;
          });

          return context;
        } catch (e) {
          return `知识库搜索出现异常，请稍后再试或联系人工客服。`;
        }
      },
    });

    tools.push(webSearchTool);
    tools.push(ragSearchTool);

    return tools;
  }

  async ask(question: string): Promise<void> {
    if (!this.agentExecutor) {
      await this.initAgentExecutor();
    }

    if (!question) {
      console.error("内容不能为空");
      return;
    }

    console.log("Question:\n", question);

    await this.memory.addUserMessage(question);
    const chat_history = await this.memory.getHistory();

    console.log("Chat History:\n", chat_history);

    const result = await this.agentExecutor?.invoke({
      input: question,
      chat_history,
    });

    const answer = result?.output || "抱歉，我无法回答这个问题。";

    await this.memory.addAIMessage(answer);

    console.log("Answer:\n", answer);
  }

  async *stream(question: string): AsyncGenerator<any, void, unknown> {
    if (!this.agentExecutor) {
      await this.initAgentExecutor();
    }

    if (!question) {
      console.error("内容不能为空");
      return;
    }

    console.log("Question:\n", question);
    await this.memory.addUserMessage(question);
    const chat_history = await this.memory.getHistory();

    try {
      const stream = await this.agentExecutor?.stream({
        input: question,
        chat_history,
      });

      if (stream) {
        for await (const chunk of stream) {
          console.log("Stream chunk:", JSON.stringify(chunk, null, 2));

          if (chunk.agent && chunk.agent.messages) {
            for (const message of chunk.agent.messages) {
              yield {
                type: "agent_thought",
                content: message.content,
                timestamp: new Date().toISOString(),
              };
            }
          }

          if (chunk.tools && chunk.tools.messages) {
            for (const message of chunk.tools.messages) {
              yield {
                type: "tool_call",
                tool_name: message.name || "unknown",
                content: message.content,
                timestamp: new Date().toISOString(),
              };
            }
          }

          if (chunk.output) {
            await this.memory.addAIMessage(chunk.output);
            yield {
              type: "final_answer",
              content: chunk.output,
              timestamp: new Date().toISOString(),
            };
          }
        }
      }
    } catch (error) {
      console.error("Stream error:", error);
      yield {
        type: "error",
        content: `处理过程中出现错误: ${error}`,
        timestamp: new Date().toISOString(),
      };
    }
  }

  async streamSimple(question: string): Promise<string> {
    if (!this.agentExecutor) {
      await this.initAgentExecutor();
    }

    if (!question) {
      console.error("内容不能为空");
      return "内容不能为空";
    }

    console.log("Question:\n", question);
    await this.memory.addUserMessage(question);
    const chat_history = await this.memory.getHistory();

    try {
      const stream = await this.agentExecutor?.stream({
        input: question,
        chat_history,
      });
      let finalAnswer = "";

      if (stream) {
        for await (const chunk of stream) {
          if (chunk?.output) {
            finalAnswer = chunk?.output;
            await this.memory.addAIMessage(finalAnswer);
            break;
          }
        }
      }

      console.log(
        "Answer:\n",
        finalAnswer ? finalAnswer : "抱歉，我无法回答这个问题。",
      );
      return finalAnswer;
    } catch (error) {
      console.error("StreamSimple error:", error);
      const errorMessage = `处理过程中出现错误: ${error}`;
      await this.memory.addAIMessage(errorMessage);
      return errorMessage;
    }
  }

  async addDocument(document: Document): Promise<void> {
    await this.ragManager.addDocument(document);
  }

  // 便捷方法：处理产品咨询
  async askProduct(productName: string): Promise<string> {
    const question = `我想了解${productName}的相关信息`;
    return await this.streamSimple(question);
  }

  // 便捷方法：处理服务咨询
  async askService(serviceType: string): Promise<string> {
    const question = `请问${serviceType}怎么购买？`;
    return await this.streamSimple(question);
  }

  // 便捷方法：处理政策咨询
  async askPolicy(policyType: string): Promise<string> {
    const question = `请问关于${policyType}的政策是什么？`;
    return await this.streamSimple(question);
  }

  // 便捷方法：处理售后咨询
  async askAfterSales(issue: string): Promise<string> {
    const question = `我遇到了${issue}的问题，该怎么解决？`;
    return await this.streamSimple(question);
  }
}

async function main() {
  const agent = new RAGAgent();

  await agent.initialize();

  const customerQuestions = [
    "贵公司的主要产品是什么？",
    "如何购买你们的服务？",
    "退款政策是怎样的？",
    "你们提供技术支持吗？",
    "新用户有什么优惠吗？",
    "你们的工作时间是多久？",
  ];

  console.log("=== AI客服助手测试 ===");
  console.log("模拟用户咨询场景：\n");

  for (const question of customerQuestions) {
    console.log(`\n用户：${question}`);
    console.log("客服：");
    await agent.streamSimple(question);
    console.log("\n" + "=".repeat(50) + "\n");
  }
}

main();

export { MemoryManage, RAGManager, RAGAgent };
