# Agents 模块架构与功能分析

> 生成时间: 2026-04-07
> 源码路径: `src/agents/rag/`

---

## 1. 模块总览

```
src/agents/rag/
├── index.ts        # RagAgent 核心类 — 对话 Agent 入口
├── bm25.ts         # BM25 关键词检索器工厂
├── vectorstore.ts  # 向量存储工厂（内存 + 阿里通义 Embedding）
├── cache.ts        # 多层级缓存系统（L1 内存 + L2 Redis）
└── reranker.ts     # 重排序 API 客户端（阿里 DashScope）
```

RAG Agent 完成一次问答的流程：

```
用户提问 → Hybrid Retrieve (Vector + BM25) → Rerank → Prompt 组装 → LLM 生成 → 返回答案
                ↕                                   ↕
           Cache (L1/L2)                      Cache (L1/L2)
```

---

## 2. 各文件详细分析

### 2.1 `index.ts` — RagAgent 主类

**设计模式**: Factory + Async Init（`static async create()`）

| 职责 | 实现细节 |
|------|----------|
| LLM | `ChatDeepSeek`（deepseek-chat），temperature 0.7 |
| Agent 框架 | LangGraph `createAgent`，带 MemorySaver checkpointer |
| 文档加载 | 从 `txt1.txt` / `txt2.txt` 加载（`TextLoader`） |
| 检索策略 | **混合检索** — 向量搜索 + BM25 并行执行 |
| 重排序 | `Reranker.rerank()` 调用阿里 qwen3-rerank，取 top 3 |
| 会话管理 | sessionId（`rag_{uuid}`），对话历史存 Redis（TTL 24h） |
| 中间件 | 默认挂载 `summarizationMiddleware`（4000 token 触发摘要） |

**核心方法**:

- `ask(question)` — 主流程：hybrid retrieve → rerank → prompt 模板 → agent invoke → 保存历史 → 返回 `{answer, context}`
- `hybridRetrieve(query)` — `Promise.all` 并行调用 vector 和 BM25
- `rerank(query, docs)` — 调用 Reranker，返回排序后的文档列表

### 2.2 `bm25.ts` — BM25 检索器

- 基于词频的经典关键词检索，不依赖 Embedding
- 使用 `RecursiveCharacterTextSplitter` 分块（默认 1000 字符，重叠 100）
- 默认返回 top 5 文档

### 2.3 `vectorstore.ts` — 向量存储

- Embedding 模型: 阿里通义 `text-embedding-v1`
- 存储: `MemoryVectorStore`（进程内），重启后数据丢失
- 同样使用 `RecursiveCharacterTextSplitter` 分块

### 2.4 `cache.ts` — 多层缓存系统

**架构**: L1（LRU 内存，≤500 条，≤5min TTL） + L2（Redis）

**5 个缓存层级**:

| 层级 | Key 格式 | 默认 TTL |
|------|----------|----------|
| `QUERY` | 全链路结果 | 1h |
| `EMBEDDING` | Embedding 向量 | 24h |
| `RETRIEVAL` | 检索 doc IDs | 1h |
| `RERANK` | 重排序结果 | 30min |
| `LLM` | LLM 生成结果 | 10min |

**特性**:
- Key 生成: `{namespace}:{version}:{layer}:{md5(params)}`
- 版本号控制缓存失效
- `invalidateLayer()` / `invalidateAll()` 批量失效
- 单例导出 `export default new RagCache()`

### 2.5 `reranker.ts` — 重排序客户端

- 调用阿里 DashScope `/reranks` API
- 默认模型: `qwen3-rerank`
- 支持自定义 instruct（搜索指令）

---

## 3. 外部依赖关系

```
RagAgent
  ├── LangChain LangGraph (createAgent, MemorySaver, summarizationMiddleware)
  ├── LangChain DeepSeek (ChatDeepSeek)
  ├── LangChain Community (BM25Retriever, AlibabaTongyiEmbeddings)
  ├── @db/redis — ioredis 单例
  ├── @utils/sessionId — UUID session 生成
  └── @utils/md5 — 缓存 key 哈希
```

**使用方**: `src/server/routes/chat.ts` 通过 `agentCache`（内存 Map）缓存 Agent 实例，按 sessionId 复用。

---

## 4. 建议与改进方向

### 4.1 架构层面

| # | 问题 | 建议 |
|---|------|------|
| 1 | **Cache 模块已实现但未接入** — `cache.ts` 功能完善（5 层缓存），但 `RagAgent.ask()` 完全没有使用它 | 在 `ask()` / `hybridRetrieve()` / `rerank()` 各阶段接入对应缓存层，可显著降低重复查询的延迟和 API 成本 |
| 2 | **MemoryVectorStore 不可持久化** — 重启后所有向量数据丢失，需重新 Embedding | 迁移到持久化方案（如 `RedisVectorStore`、`PgVector`、`Milvus`），避免冷启动延迟 |
| 3 | **文档源硬编码** — `TXT_FILES` 写死为两个 txt 文件 | 抽象为 DocumentSource 接口，支持目录扫描、数据库、API 等多来源 |
| 4 | **agentCache 无过期策略** — `chat.ts` 中的 Map 只增不删，长期运行会内存泄漏 | 增加 LRU/TTL 淘汰机制，或利用 Redis 管理 session 映射 |

### 4.2 检索质量

| # | 问题 | 建议 |
|---|------|------|
| 5 | **混合检索无去重/融合** — `hybridRetrieve` 简单拼接两路结果，可能有重复文档 | 实现 Reciprocal Rank Fusion (RRF) 或基于分数的加权融合 |
| 6 | **chunk 参数未调优** — BM25 和 VectorStore 都使用默认 1000/100 的分块参数 | 中文场景建议 chunkSize 500-800、overlap 50-100，并做 A/B 测试 |
| 7 | **Embedding 模型版本较旧** — 使用 `text-embedding-v1`，阿里已有 v3/v4 | 升级到 `text-embedding-v3` 获得更好的语义表征 |

### 4.3 工程健壮性

| # | 问题 | 建议 |
|---|------|------|
| 8 | **Reranker 无重试/降级** — API 调用失败直接抛异常 | 添加重试机制（如指数退避），失败时 fallback 到原始顺序 |
| 9 | **rerankPromptTemplate 未使用** — `index.ts:87-93` 定义了 LLM rerank prompt 但从未调用 | 删除死代码，或实现 LLM-based rerank 作为 API rerank 的降级方案 |
| 10 | **Redis 连接错误只 console.error** — 缓存失败静默降级但不记录指标 | 添加结构化日志和监控指标（如 Prometheus counter） |
| 11 | **SSE 流式响应未真正流式** — `chat.ts` 的 `/stream` 路径实际等待完整响应后一次性推送 | 接入 LLM streaming，逐 token 推送 SSE 事件 |

### 4.4 代码质量

| # | 问题 | 建议 |
|---|------|------|
| 12 | **类型标注不一致** — `rerank_docs: any`（index.ts:189） | 替换 `any` 为 `string[]` |
| 13 | **变量命名** — `ducs_list`（index.ts:182）应为 `docs_list` | 修复拼写错误 |
| 14 | **rerank 中间缓存结果构造假数据** — cache.ts:311-318 用递减分数伪造 cached rerank 结果 | 缓存完整的 `RerankResponse` 而非仅文本，避免信息丢失 |
| 15 | **Summary Memory Middleware 未使用** — `src/middleware/summary-memory.ts` 已实现但未在 Agent 中挂载 | 在 `RagAgentConfig.middleware` 中集成，替换或补充默认的 `summarizationMiddleware` |
