import { BM25Retriever } from "@langchain/community/retrievers/bm25";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

export interface CreateBM25RetrieverOptions {
  texts: string[];
  source?: string;
  chunkSize?: number;
  chunkOverlap?: number;
  /** 返回的文档数量，默认 5 */
  k?: number;
}

export async function createBM25Retriever(
  options: CreateBM25RetrieverOptions,
): Promise<BM25Retriever> {
  const {
    texts,
    source = "unknown",
    chunkSize = 1000,
    chunkOverlap = 100,
    k = 5,
  } = options;

  const docs = texts.map(
    (text) => new Document({ pageContent: text, metadata: { source } }),
  );

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize,
    chunkOverlap,
  });
  const chunks = await splitter.splitDocuments(docs);

  const retriever = BM25Retriever.fromDocuments(chunks, { k });

  return retriever;
}

export default createBM25Retriever;
