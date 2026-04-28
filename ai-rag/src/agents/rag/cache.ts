import getRedisClient from "@db/redis/index.js";
import { md5 } from "@utils/md5.js";

// ============================================================
// Types
// ============================================================

/** 缓存层级 */
export enum CacheLayer {
  QUERY = "query",
  EMBEDDING = "embedding",
  RETRIEVAL = "retrieval",
  RERANK = "rerank",
  LLM = "llm",
}

/** 各层级 TTL 配置（秒） */
export interface CacheTTLConfig {
  query: number;
  embedding: number;
  retrieval: number;
  rerank: number;
  llm: number;
}

/** 实例化配置 */
export interface RagCacheConfig {
  /** 版本号，用于缓存失效，默认 "v1" */
  version?: string;
  /** 命名空间前缀，默认 "rag" */
  namespace?: string;
  /** LRU 内存缓存最大条目数，默认 500 */
  maxMemoryEntries?: number;
  /** 自定义各层级 TTL（秒） */
  ttl?: Partial<CacheTTLConfig>;
}

/** 缓存 Key 参数 */
export interface CacheKeyParams {
  query: string;
  topK?: number;
  modelName?: string;
  rerankModel?: string;
}

/** 默认 TTL（与设计文档一致） */
const DEFAULT_TTL: Readonly<CacheTTLConfig> = {
  query: 3600, // 1h
  embedding: 86400, // 24h
  retrieval: 3600, // 1h
  rerank: 1800, // 30min
  llm: 600, // 10min
};

// ============================================================
// L1: LRU In-Memory Cache
// ============================================================

class LRUCache<T> {
  private cache = new Map<string, { value: T; expiresAt: number }>();
  private readonly maxSize: number;

  constructor(maxSize = 500) {
    this.maxSize = maxSize;
  }

  get(key: string): T | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return undefined;
    }
    this.cache.delete(key);
    this.cache.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, ttlMs: number): void {
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey !== undefined) this.cache.delete(firstKey);
    }
    this.cache.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }
}

// ============================================================
// RagCache Class
// ============================================================

/** L1 内存缓存 TTL 上限（5 分钟） */
const L1_TTL_CAP_MS = 5 * 60 * 1000;

export class RagCache {
  private readonly version: string;
  private readonly namespace: string;
  private readonly ttl: Readonly<CacheTTLConfig>;
  private readonly memoryCache: LRUCache<string>;

  constructor(config: RagCacheConfig = {}) {
    this.version = config.version ?? "v1";
    this.namespace = config.namespace ?? "rag";
    this.ttl = { ...DEFAULT_TTL, ...config.ttl };
    this.memoryCache = new LRUCache<string>(config.maxMemoryEntries ?? 500);
  }

  // ----------------------------------------------------------
  // Cache Key
  // ----------------------------------------------------------

  /** 标准化 query */
  private normalizeQuery(query: string): string {
    return query.trim().toLowerCase().replace(/\s+/g, " ");
  }

  /**
   * 生成缓存 Key
   * 格式: {namespace}:{version}:{layer}:{md5(params)}
   */
  generateKey(layer: CacheLayer, params: CacheKeyParams): string {
    const { query, topK = 5, modelName = "", rerankModel = "" } = params;
    const normalizedQuery = this.normalizeQuery(query);
    const raw = `query=${normalizedQuery}|k=${topK}|model=${modelName}|rerank=${rerankModel}|v=${this.version}`;
    const hash = md5(raw);
    return `${this.namespace}:${this.version}:${layer}:${hash}`;
  }

  // ----------------------------------------------------------
  // L1 + L2 通用读写
  // ----------------------------------------------------------

  private async getFromCache<T>(key: string): Promise<T | undefined> {
    // L1
    const memValue = this.memoryCache.get(key);
    if (memValue !== undefined) {
      try {
        return JSON.parse(memValue) as T;
      } catch {
        return undefined;
      }
    }

    // L2: Redis
    try {
      const redis = getRedisClient();
      const raw = await redis.get(key);
      if (raw === null) return undefined;

      this.memoryCache.set(key, raw, L1_TTL_CAP_MS);
      return JSON.parse(raw) as T;
    } catch (error) {
      console.error("[rag-cache] redis get failed:", error);
      return undefined;
    }
  }

  private async setToCache<T>(
    key: string,
    value: T,
    ttlSeconds: number,
  ): Promise<void> {
    const serialized = JSON.stringify(value);

    this.memoryCache.set(
      key,
      serialized,
      Math.min(ttlSeconds * 1000, L1_TTL_CAP_MS),
    );

    try {
      const redis = getRedisClient();
      await redis.set(key, serialized, "EX", ttlSeconds);
    } catch (error) {
      console.error("[rag-cache] redis set failed:", error);
    }
  }

  // ----------------------------------------------------------
  // Query Cache（整链路缓存）
  // ----------------------------------------------------------

  async getQuery(params: CacheKeyParams): Promise<string | undefined> {
    const key = this.generateKey(CacheLayer.QUERY, params);
    return this.getFromCache<string>(key);
  }

  async setQuery(params: CacheKeyParams, response: string): Promise<void> {
    const key = this.generateKey(CacheLayer.QUERY, params);
    await this.setToCache(key, response, this.ttl.query);
  }

  // ----------------------------------------------------------
  // Embedding Cache（TTL 24h）
  // ----------------------------------------------------------

  async getEmbedding(query: string): Promise<number[] | undefined> {
    const key = this.generateKey(CacheLayer.EMBEDDING, { query });
    return this.getFromCache<number[]>(key);
  }

  async setEmbedding(query: string, embedding: number[]): Promise<void> {
    const key = this.generateKey(CacheLayer.EMBEDDING, { query });
    await this.setToCache(key, embedding, this.ttl.embedding);
  }

  // ----------------------------------------------------------
  // Retrieval Cache（doc ids）
  // ----------------------------------------------------------

  async getRetrieval(params: CacheKeyParams): Promise<string[] | undefined> {
    const key = this.generateKey(CacheLayer.RETRIEVAL, params);
    return this.getFromCache<string[]>(key);
  }

  async setRetrieval(params: CacheKeyParams, docIds: string[]): Promise<void> {
    const key = this.generateKey(CacheLayer.RETRIEVAL, params);
    await this.setToCache(key, docIds, this.ttl.retrieval);
  }

  // ----------------------------------------------------------
  // Rerank Cache（doc_ids 参与 hash）
  // ----------------------------------------------------------

  async getRerank(
    params: CacheKeyParams,
    docIds: string[],
  ): Promise<string[] | undefined> {
    const key = this.generateKey(CacheLayer.RERANK, {
      ...params,
      query: `${params.query}:${docIds.join(",")}`,
    });
    return this.getFromCache<string[]>(key);
  }

  async setRerank(
    params: CacheKeyParams,
    docIds: string[],
    rerankedIds: string[],
  ): Promise<void> {
    const key = this.generateKey(CacheLayer.RERANK, {
      ...params,
      query: `${params.query}:${docIds.join(",")}`,
    });
    await this.setToCache(key, rerankedIds, this.ttl.rerank);
  }

  // ----------------------------------------------------------
  // LLM Cache（最终生成结果）
  // ----------------------------------------------------------

  async getLLM(
    prompt: string,
    params: CacheKeyParams,
  ): Promise<string | undefined> {
    const key = this.generateKey(CacheLayer.LLM, {
      ...params,
      query: prompt,
    });
    return this.getFromCache<string>(key);
  }

  async setLLM(
    prompt: string,
    params: CacheKeyParams,
    response: string,
  ): Promise<void> {
    const key = this.generateKey(CacheLayer.LLM, {
      ...params,
      query: prompt,
    });
    await this.setToCache(key, response, this.ttl.llm);
  }

  // ----------------------------------------------------------
  // 缓存失效
  // ----------------------------------------------------------

  /** 失效指定层级缓存 */
  async invalidateLayer(layer: CacheLayer): Promise<void> {
    const pattern = `${this.namespace}:${this.version}:${layer}:*`;

    this.memoryCache.clear();

    try {
      const redis = getRedisClient();
      const stream = redis.scanStream({ match: pattern, count: 100 });
      const pipeline = redis.pipeline();

      stream.on("data", (keys: string[]) => {
        if (keys.length > 0) pipeline.del(...keys);
      });

      await new Promise<void>((resolve, reject) => {
        stream.on("end", () => resolve());
        stream.on("error", reject);
      });
      await pipeline.exec();
    } catch (error) {
      console.error("[rag-cache] invalidate layer failed:", error);
    }
  }

  /** 失效数据依赖层缓存（retrieval + rerank） */
  async invalidateDataDependent(): Promise<void> {
    await this.invalidateLayer(CacheLayer.RETRIEVAL);
    await this.invalidateLayer(CacheLayer.RERANK);
  }

  /** 失效全部缓存 */
  async invalidateAll(): Promise<void> {
    const pattern = `${this.namespace}:${this.version}:*`;

    this.memoryCache.clear();

    try {
      const redis = getRedisClient();
      const stream = redis.scanStream({ match: pattern, count: 100 });
      const pipeline = redis.pipeline();

      stream.on("data", (keys: string[]) => {
        if (keys.length > 0) pipeline.del(...keys);
      });

      await new Promise<void>((resolve, reject) => {
        stream.on("end", () => resolve());
        stream.on("error", reject);
      });
      await pipeline.exec();
    } catch (error) {
      console.error("[rag-cache] invalidate all failed:", error);
    }
  }

  // ----------------------------------------------------------
  // Getters
  // ----------------------------------------------------------

  getVersion(): string {
    return this.version;
  }

  getTTL(): Readonly<CacheTTLConfig> {
    return this.ttl;
  }
}

export default new RagCache();
