# 2026 年主流 Agent Memory 架构（生产级方案）

## 一、核心结论

现代 Agent Memory 的最佳实践：

> **Short Memory + Summary Memory + RAG + Event Log + Memory Orchestrator**

---

## 二、整体架构

```
                ┌──────────────────────┐
                │   Event Log（真相）   │
                │  (DB / Kafka / S3)   │
                └─────────┬────────────┘
                          │
        ┌─────────────────▼─────────────────┐
        │        Memory Orchestrator         │
        └──────┬──────────┬──────────┬──────┘
               │          │          │
     ┌─────────▼───┐ ┌────▼────┐ ┌───▼────────┐
     │ ShortMemory │ │ Summary │ │    RAG     │
     │ (window)    │ │ (state) │ │ (vector DB)│
     └─────────────┘ └─────────┘ └────────────┘
```

---

## 三、记忆分层设计

### 1. Short Memory（短期记忆）

**作用：** 保证当前对话上下文质量

- 最近 6~12 条对话
- 包含完整 tool 调用链
- 不做压缩

**特点：**
- 高精度
- 高成本（token）

---

### 2. Summary Memory（中期记忆）

**作用：** 表达"当前状态"，而非历史

必须结构化：

```json
{
  "user_goal": "",
  "current_task": "",
  "decisions": [],
  "constraints": [],
  "open_loops": []
}
```

**设计原则：**
- 增量更新（不是重写）
- 不递归 summary
- 可校验（schema）

---

### 3. RAG Memory（长期记忆）

**作用：** 可检索知识库

- 用户偏好
- 历史行为
- 文档知识

**特点：**
- 向量检索
- 非连续上下文

---

### 4. Event Log（事件日志）

**作用：系统真实数据源（Source of Truth）**

存储：
- 所有 message
- 所有 state 操作（如 RemoveMessage）

用途：
- 回放（replay）
- 调试
- 重建 summary（防漂移）

---

## 四、核心执行流程

### Step 1：构建上下文（beforeModel）

```ts
context = [
  systemPrompt,
  summaryMemory,
  ...recentMessages,
  ...ragDocuments
]
```

---

### Step 2：模型推理

```ts
response = await llm.invoke(context)
```

---

### Step 3：记录事件

```ts
eventLog.append({ state, response })
```

---

### Step 4：更新 Memory（afterModel）

- 更新 short memory（滑动窗口）
- 更新 summary（增量更新）
- 写入 RAG（可选）

---

## 五、防止 Summary 漂移的关键策略

### 1. 结构化 Summary

避免自然语言，使用 JSON schema

---

### 2. 增量更新

```ts
summary = update(old_summary, new_messages)
```

---

### 3. 双轨记忆

```
summary + recent messages
```

---

### 4. 定期重建

从 Event Log 全量生成 summary

---

## 六、Memory Orchestrator 示例

```ts
class MemoryManager {
  constructor({ shortMemory, summaryStore, vectorStore, eventLog }) {}

  async buildContext(query) {
    const summary = await this.summaryStore.get()
    const recent = this.shortMemory.get()
    const rag = await this.vectorStore.search(query)

    return [summary, ...recent, ...rag]
  }

  async update(state, response) {
    await this.eventLog.append({ state, response })
    await this.shortMemory.update(state)
    await this.summaryStore.update(state)
    await this.vectorStore.add(state)
  }
}
```

---

## 七、设计原则（必须遵守）

1. Summary 是状态，不是历史
2. 原始数据必须可回溯（Event Log）
3. Short Memory 保证推理质量
4. RAG 提供长期知识
5. 所有 memory 解耦

---

## 八、一句话总结

> **Agent Memory = 状态机（Summary） + 窗口（Short） + 检索（RAG） + 事件日志（Event Log）**

---

## 九、进阶方向

- 多用户 memory 隔离
- Redis / Postgres 持久化
- Summary embedding 融合 RAG
- 多 Agent 共享 memory 架构
