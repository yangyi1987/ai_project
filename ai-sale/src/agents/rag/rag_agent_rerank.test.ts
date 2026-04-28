import { RagAgentRerank } from "./rag_agent_rerank";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";

async function loadTestData(): Promise<MemoryVectorStore> {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const filePath = path.join(__dirname, "./1.txt");
  const text = await readFile(filePath, "utf-8");
  console.log(`   加载测试文件: ${filePath} (${text.length} 字符)`);

  const docs = [new Document({ pageContent: text, metadata: { source: filePath } })];
  const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 500, chunkOverlap: 50 });
  const chunks = await splitter.splitDocuments(docs);
  console.log(`   文档分割: ${chunks.length} 个 chunks`);

  const embeddings = new AlibabaTongyiEmbeddings({
    apiKey: process.env.TONGYI_API_KEY,
    modelName: "text-embedding-v1",
  });

  const vectorstore = await MemoryVectorStore.fromDocuments(chunks, embeddings);
  console.log(`   向量库创建完成`);
  return vectorstore;
}

async function main() {
  console.log("=== 开始测试 RagAgentRerank (带 Rerank 的 RAG Agent) ===\n");

  // 0. 加载测试数据
  console.log("0. 加载测试数据 (1.txt)...");
  const vectorstore = await loadTestData();

  // 1. 创建实例
  console.log("\n1. 创建 RagAgentRerank 实例...");
  console.log("   配置: initialK=10, topK=3");
  const agent = await RagAgentRerank.create({ initialK: 10, topK: 3 });

  // 替换向量库为有数据的实例
  (agent as any).vectorstore = vectorstore;
  console.log("   RagAgentRerank 实例创建成功");
  console.log(`   Session ID: ${agent.getSessionId()}`);
  console.log(`   Model: ${agent.getModel().constructor.name}`);
  console.log(`   Rerank Model: ${agent.getRerankModel().constructor.name}`);
  console.log(`   Vectorstore: ${agent.getVectorstore().constructor.name}`);
  console.log(`   Checkpointer: ${agent.getCheckpointer().constructor.name}`);
  console.log(`   initialK: ${agent.getInitialK()}`);
  console.log(`   topK: ${agent.getTopK()}\n`);

  // 2. 多轮对话测试
  console.log("2. 开始多轮对话测试...\n");
  console.log("=".repeat(60));

  const questions = [
    "林雨萌做了什么?",
    "张三和李四是什么关系?",
    "这个故事发生在哪里?",
  ];

  for (let i = 0; i < questions.length; i++) {
    const question = questions[i];
    console.log(`\n[第 ${i + 1} 轮对话]`);
    console.log(`用户: ${question}`);
    console.log("-".repeat(40));

    console.time(`第 ${i + 1} 轮总耗时`);
    const result = await agent.ask(question);
    console.timeEnd(`第 ${i + 1} 轮总耗时`);

    console.log("\n--- Rerank 结果 ---");
    console.log(`召回候选文档数: ${result.rankedDocuments.length} (topK=${agent.getTopK()})`);
    result.rankedDocuments.forEach((doc, idx) => {
      console.log(
        `  [${idx + 1}] 原始索引=${doc.index} | 评分=${doc.score} | 内容前80字: ${doc.content.substring(0, 80).replace(/\n/g, " ")}...`,
      );
    });

    console.log("\n--- 最终上下文 ---");
    console.log(
      result.context.substring(0, 300).replace(/\n/g, " ") +
        (result.context.length > 300 ? "..." : ""),
    );

    console.log("\n--- AI 回答 ---");
    console.log(result.answer);

    console.log("\n" + "=".repeat(60));
  }

  // 3. 测试 parseRerankResponse 的容错性（间接测试）
  console.log("\n3. 测试不同 topK 配置...");
  const agentSmall = await RagAgentRerank.create({
    initialK: 5,
    topK: 1,
  });
  console.log("   创建 topK=1 的实例，测试只保留最相关文档");
  const smallResult = await agentSmall.ask("林雨萌做了什么?");
  console.log(`   Rerank 结果数: ${smallResult.rankedDocuments.length}`);
  if (smallResult.rankedDocuments.length > 0) {
    console.log(
      `   最高分文档: 评分=${smallResult.rankedDocuments[0].score} | 内容前80字: ${smallResult.rankedDocuments[0].content.substring(0, 80).replace(/\n/g, " ")}...`,
    );
  }
  console.log(`   AI 回答: ${smallResult.answer}`);

  // 4. 最终汇总
  console.log("\n\n4. 最终状态汇总");
  console.log("-".repeat(30));
  console.log(`总对话轮数: ${questions.length + 1}`);

  console.log("\n=== 测试完成 ===");
}

main().catch((error) => {
  console.error("测试出错:", error);
  console.error(error.stack);
  process.exit(1);
});
