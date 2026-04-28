import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

export interface CreateVectorStoreOptions {
  texts: string[];
  source?: string;
  chunkSize?: number;
  chunkOverlap?: number;
  apiKey?: string;
  modelName?:
    | "text-embedding-v1"
    | "text-embedding-v2"
    | "text-embedding-v3"
    | "text-embedding-v4"
    | "multimodal-embedding-v1";
}

export async function createVectorstore(
  options: CreateVectorStoreOptions,
): Promise<MemoryVectorStore> {
  const {
    texts,
    source = "unknown",
    chunkSize = 1000,
    chunkOverlap = 100,
    apiKey = process.env.TONGYI_API_KEY,
    modelName = "text-embedding-v1",
  } = options;

  const docs = texts.map(
    (text) => new Document({ pageContent: text, metadata: { source } }),
  );

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize,
    chunkOverlap,
  });
  const chunks = await splitter.splitDocuments(docs);

  const embeddings = new AlibabaTongyiEmbeddings({
    apiKey,
    modelName,
  });

  const vectorstore = await MemoryVectorStore.fromDocuments(chunks, embeddings);
  return vectorstore;
}

export default createVectorstore;
