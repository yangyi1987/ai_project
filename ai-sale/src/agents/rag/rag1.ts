import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";
import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { ChatPromptTemplate } from "@langchain/core/prompts";
// import { VectorStoreRetriever } from "@langchain/core/vectorstores";
import { ChatDeepSeek } from "@langchain/deepseek";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import dotenv from "dotenv";
dotenv.config();

async function main() {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const filePath = path.join(__dirname, "./1.txt");

  // 1. 加载文本文件
  const text = await readFile(filePath, "utf-8");
  const docs = [
    new Document({ pageContent: text, metadata: { source: filePath } }),
  ];

  // 2. 分割文档为 chunks
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 100,
  });

  // 获取 1.txt 的内容
  const chunks = await splitter.splitDocuments(docs);

  console.log("分块数量:", chunks.length);
  console.log(process.env.TONGYI_API_KEY);

  const alibabaTongyiEmbeddings = new AlibabaTongyiEmbeddings({
    apiKey: process.env.TONGYI_API_KEY,
    modelName: "text-embedding-v1",
  });

  const vectorstore = await MemoryVectorStore.fromDocuments(
    chunks,
    alibabaTongyiEmbeddings,
  );

  const question = "林雨萌做了什么?";
  const results = await vectorstore.similaritySearchWithScore(question, 3);
  console.log("results", results);

  const model = new ChatDeepSeek({
    apiKey: process.env.DEEPSEEK_API_KEY,
    modelName: "deepseek-chat",
  });

  const prompt =
    ChatPromptTemplate.fromTemplate(`请根据下面提供的上下文信息来回答问题。
  请确保你的回答完全基于这些上下文。
  如果上下文中没有足够的信息来回答问题，请直接告知：“抱歉，我无法根据提供的上下文找到相关信息来回答此问题。”

  上下文:
  {context}

  问题: {question}

  回答:`);

  const context = results.map(([doc]) => doc.pageContent).join("\n\n");

  const input = await prompt.format({ context, question });

  const result = await model.invoke(input);
  console.log("result", result);
  return vectorstore;
}

main().catch(console.error);
