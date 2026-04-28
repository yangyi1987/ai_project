import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";
import { Chroma } from "@langchain/community/vectorstores/chroma";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import dotenv from "dotenv";
import { Document } from "langchain";

dotenv.config();

const CHROMA_URL = process.env.CHROMA_URL || "http://localhost:8000";
const COLLECTION_NAME = "summarization_message_rag";

export class SummarizationRAG {
  private vectorStore: Chroma;
  private embeddings: AlibabaTongyiEmbeddings;
  private textSplitter: RecursiveCharacterTextSplitter;
  private sessionId: string;
  private k: number = 2;

  constructor(sessionId: string) {
    this.sessionId = sessionId;
    this.textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 100,
    });
    this.embeddings = new AlibabaTongyiEmbeddings({
      apiKey: process.env.ALIBABA_TONGYI_API_KEY,
      modelName: "text-embedding-v1",
    });
    this.vectorStore = new Chroma(this.embeddings, {
      url: CHROMA_URL,
      collectionName: COLLECTION_NAME,
    });
  }

  private get filter() {
    return { sessionId: this.sessionId, type: "summarization_message" };
  }

  async addSummaryMessagetoRag(text: string) {
    const chunks = await this.textSplitter.splitText(text);
    const documents = chunks.map(
      (chunk) =>
        new Document({
          pageContent: chunk,
          metadata: {
            sessionId: this.sessionId,
            type: "summarization_message",
          },
        }),
    );
    await this.vectorStore.addDocuments(documents);
  }

  async similaritySearchWithScore(text: string) {
    const result = await this.vectorStore.similaritySearchWithScore(
      text,
      this.k,
      this.filter,
    );
    return result;
  }

  async similaritySearch(text: string) {
    const result = await this.vectorStore.similaritySearch(
      text,
      this.k,
      this.filter,
    );
    return result;
  }
}
