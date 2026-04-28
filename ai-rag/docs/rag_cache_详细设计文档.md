# RAG Cache 详细设计文档（工程级）

## 一、背景与目标

在 RAG（Retrieval-Augmented Generation）系统中，整体链路如下：

```
Query → Embedding → Retrieval → Rerank → LLM
```

问题：
- 延迟高（多阶段调用）
- 成本高（Embedding + LLM）
- 重复计算多（相同/相似 Query）

**RAG Cache 的目标：**
1. 降低延迟
2. 降低成本
3. 提升吞吐
4. 提升稳定性（抗抖动）

---

## 二、整体缓存分层架构

```
                用户 Query
                     ↓
            [ Query Cache ]
                     ↓
            [ Embedding Cache ]
                     ↓
            [ Retrieval Cache ]
                     ↓
            [ Rerank Cache ]
                     ↓
            [ LLM Cache ]
                     ↓
                  Response
```

每一层都是“可独立命中”的缓存点。

---

## 三、缓存分层详解

### 1. Query Cache（整链路缓存）

**定义：**直接缓存最终结果

```
key: rag:query:{hash}
value: final_response
```

**适用场景：**
- FAQ系统
- 客服机器人
- 重复问题高

**优点：**
- 命中后 0 成本
- 延迟最低

**缺点：**
- query 变化敏感（命中率低）

**优化：语义 Query Cache**
- 使用 embedding 做相似匹配
- cosine > 0.9 认为命中

---

### 2. Embedding Cache（核心层）

**定义：**缓存 query embedding

```
key: embedding:{hash(query)}
value: vector
```

**为什么重要：**
- embedding API 成本高
- 高频调用

**策略：**
- TTL: 24h
- LRU eviction

**关键优化：**
- normalization（统一大小写/去空格）

---

### 3. Retrieval Cache（检索缓存）

**定义：**缓存召回结果（doc ids）

```
key: retrieval:{hash(query)}
value: [doc_ids]
```

**适用：**
- PostgreSQL / ES 查询成本高

**问题：**
- 数据更新 → cache 脏

**解决方案：**
1. TTL（短）
2. version 控制
3. 主动失效（推荐）

```
rag:v2:retrieval:{hash}
```

---

### 4. Rerank Cache

**定义：**缓存重排结果

```
key: rerank:{query_hash}:{doc_hash}
value: reranked_docs
```

**适用：**
- cross-encoder / bge reranker

**关键点：**
- doc_ids 必须参与 hash

---

### 5. LLM Cache

**定义：**缓存最终生成结果

```
key: llm:{hash(prompt)}
value: response
```

**LangChain 支持：**
- InMemoryCache
- RedisCache

**策略：**
- TTL: 10min~1h

---

## 四、Cache Key 设计（核心难点）

### 错误示例

```
hash(query)
```

### 正确设计

```
hash(query + topK + model + rerank + version)
```

示例：

```
rag:v1:query:{md5(query|k=5|rerank=bge|model=gpt-4)}
```

---

## 五、缓存一致性策略

### 1. TTL 方案

| 层级 | TTL |
|------|-----|
| embedding | 24h |
| retrieval | 1h |
| rerank | 30min |
| llm | 10min |

---

### 2. 主动失效

当数据更新：

```
删除：
retrieval:*
rerank:*
```

---

### 3. 版本控制（推荐）

```
rag:v1 → rag:v2
```

优点：
- 不需要删除旧缓存
- 无停机切换

---

## 六、缓存存储架构

### 推荐结构

```
L1: 内存缓存（LRU）
L2: Redis
L3: 数据库（PostgreSQL）
```

**读流程：**

```
L1 → L2 → DB
```

---

## 七、代码示例（TS + Redis）

### Embedding Cache

```ts
async function getEmbedding(query, embedder, redis) {
  const key = `embedding:${hash(query)}`;

  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);

  const embedding = await embedder.embedQuery(query);

  await redis.set(key, JSON.stringify(embedding), "EX", 86400);
  return embedding;
}
```

---

### LLM Cache（伪代码）

```ts
async function getLLMResult(prompt) {
  const key = `llm:${hash(prompt)}`;

  const cached = await redis.get(key);
  if (cached) return cached;

  const result = await llm.invoke(prompt);

  await redis.set(key, result, "EX", 600);
  return result;
}
```

---

## 八、进阶优化

### 1. 语义缓存

```
query embedding → 相似度搜索 → 命中缓存
```

### 2. 热点预计算

- 高频 query 提前生成结果
- 存入 Query Cache

### 3. 分块缓存（Chunk Cache）

- 文档 chunk embedding 复用

### 4. 多租户隔离

```
key: tenant:{id}:rag:query:xxx
```

---

## 九、最佳实践总结

### 必做
- Embedding Cache
- LLM Cache

### 推荐
- Retrieval Cache
- Rerank Cache

### 高阶
- 语义 Cache
- 多级缓存

---

## 十、一句话总结

```
RAG Cache = 分层缓存 + 正确 Key 设计 + 一致性控制
```

---

## 十一、适配你的技术栈

```
LangChain + TS + PostgreSQL + Redis + Express
```

推荐：
- Redis：缓存层
- PostgreSQL：BM25 + pgvector
- LangChain：编排

---

## 十二、下一步优化方向

- Cache + Rerank 融合
- Cache 驱动推荐系统
- 用户行为驱动缓存策略

---

（完）

