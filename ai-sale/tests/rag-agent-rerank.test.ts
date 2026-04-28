import { describe, it, expect, beforeAll } from "vitest";
import { RagAgent } from "@/agents/rag/rag_agent_rerank";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import path from "node:path";
import { readFile } from "node:fs/promises";

async function loadTestData(): Promise<MemoryVectorStore> {
  const filePath = path.resolve(__dirname, "../src/agents/rag/1.txt");
  const text = await readFile(filePath, "utf-8");

  const docs = [new Document({ pageContent: text, metadata: { source: filePath } })];
  const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 500, chunkOverlap: 50 });
  const chunks = await splitter.splitDocuments(docs);

  const embeddings = new AlibabaTongyiEmbeddings({
    apiKey: process.env.TONGYI_API_KEY,
    modelName: "text-embedding-v1",
  });

  return MemoryVectorStore.fromDocuments(chunks, embeddings);
}

describe("RagAgent reRankContext", () => {
  let agent: RagAgent;

  beforeAll(async () => {
    const vectorstore = await loadTestData();
    agent = await RagAgent.create();
    // 替换向量库为有数据的实例
    (agent as any).vectorstore = vectorstore;
  }, 120_000);

  it(
    "should reRank context for query about 林雨萌",
    async () => {
      const query = "林雨萌做了什么?";

      // 1. 先看向量检索结果
      const { context, messageContentList } = await (agent as any).queryVectorstore(query);
      console.log("\n=== 向量检索结果 (top 5) ===");
      console.log(`检索到 ${messageContentList.length} 条文档`);
      messageContentList.forEach((c: string, i: number) => {
        console.log(`\n[${i + 1}] ${c.substring(0, 100).replace(/\n/g, " ")}...`);
      });

      // 2. 再看 rerank 结果
      const rerankedContentList = await agent.reRankContext(query, messageContentList);
      const rerankedContext = rerankedContentList.join("\n\n");
      console.log("\n=== Rerank 结果 (top 2) ===");
      rerankedContentList.forEach((c, i) => {
        console.log(`\n[${i + 1}] ${c.substring(0, 150).replace(/\n/g, " ")}...`);
      });

      console.log("\n=== rerankedContext 完整内容 ===");
      console.log(rerankedContext);

      // 断言 — LLM 可能返回不等数量的结果
      expect(rerankedContentList.length).toBeGreaterThanOrEqual(1);
      expect(rerankedContext.length).toBeGreaterThan(0);
    },
    120_000,
  );

  it(
    "should run full ask() and log rerankedContext",
    async () => {
      const result = await agent.ask("林雨萌和谢知行是什么关系?");
      console.log("\n=== ask() 结果 ===");
      console.log("answer:", result.answer);
      console.log("context (前200字):", result.context.substring(0, 200).replace(/\n/g, " "));

      expect(result.answer.length).toBeGreaterThan(0);
    },
    120_000,
  );
});
