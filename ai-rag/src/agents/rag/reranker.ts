import "dotenv/config";

// ============================================================
// Types
// ============================================================

export interface RerankRequest {
  query: string;
  documents: string[];
  /** 返回 top N 结果，默认 5 */
  topN?: number;
  /** 模型名，默认 qwen3-rerank */
  model?: string;
  /** 搜索指令 */
  instruct?: string;

  return_documents?: boolean;
}

export interface RerankResult {
  /** 文档在原始列表中的索引 */
  index: number;
  /** 相关性分数 */
  relevance_score: number;
  /** 原始文档文本 */
  document: { text: string };
}

export interface RerankResponse {
  id: string;
  results: RerankResult[];
  model: string;
}

export interface RerankerConfig {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

// ============================================================
// Reranker
// ============================================================

const DEFAULT_BASE_URL =
  "https://dashscope.aliyuncs.com/compatible-api/v1/reranks";
const DEFAULT_MODEL = "qwen3-rerank";

export class Reranker {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly defaultModel: string;

  constructor(config: RerankerConfig = {}) {
    this.apiKey = config.apiKey ?? process.env.ALIBABA_API_KEY ?? "";
    this.baseUrl = config.baseUrl ?? DEFAULT_BASE_URL;
    this.defaultModel = config.model ?? DEFAULT_MODEL;

    if (!this.apiKey) {
      throw new Error(
        "[reranker] ALIBABA_API_KEY is required. Set it in .env or pass via config.",
      );
    }
  }

  async rerank(request: RerankRequest): Promise<RerankResponse> {
    const {
      query,
      documents,
      topN = 5,
      model = this.defaultModel,
      instruct,
      return_documents,
    } = request;

    const body: Record<string, unknown> = {
      model,
      query,
      documents,
      top_n: topN,
      return_documents,
    };
    if (instruct) body.instruct = instruct;

    const response = await fetch(this.baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`[reranker] API error ${response.status}: ${text}`);
    }

    return (await response.json()) as RerankResponse;
  }
}

export default Reranker;
