import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";
import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";

/**
 * 创建向量存储的配置选项
 */
export interface CreateVectorStoreOptions {
  /** 文本内容 */
  text: string;
  /** 文档来源标识，用于元数据 */
  source?: string;
  /** 分块大小，默认 1000 */
  chunkSize?: number;
  /** 分块重叠大小，默认 100 */
  chunkOverlap?: number;
  /** 通义 API Key，默认从环境变量读取 */
  apiKey?: string;
  /** 嵌入模型名称，默认 text-embedding-v1 */
  modelName?:
    | "multimodal-embedding-v1"
    | "text-embedding-v1"
    | "text-embedding-v2"
    | "text-embedding-v3"
    | "text-embedding-v4"
    | undefined;
}

/**
 * 创建向量存储
 * @param options 配置选项
 * @returns 向量存储实例
 */
export async function createVectorstore(
  options: CreateVectorStoreOptions,
): Promise<MemoryVectorStore> {
  const {
    text,
    source = "unknown",
    chunkSize = 1000,
    chunkOverlap = 100,
    apiKey = process.env.TONGYI_API_KEY,
    modelName = "text-embedding-v1",
  } = options;

  // 1. 创建文档对象
  const docs = [new Document({ pageContent: text, metadata: { source } })];

  // 2. 分割文档为 chunks
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize,
    chunkOverlap,
  });

  const chunks = await splitter.splitDocuments(docs);

  // 3. 创建嵌入模型
  const embeddings = new AlibabaTongyiEmbeddings({
    apiKey,
    modelName,
  });

  // 4. 创建并返回向量存储
  const vectorstore = await MemoryVectorStore.fromDocuments(chunks, embeddings);

  return vectorstore;
}

export default createVectorstore;
