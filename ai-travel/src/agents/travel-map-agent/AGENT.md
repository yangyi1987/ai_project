# Travel Map Agent - 旅行路线规划助手

## 概述

Travel Map Agent 是一个基于大语言模型和高德地图 API 的智能路线规划助手。用户可以输入多个地址或地点描述，Agent 会自动解析地址、查询位置信息，并规划出最优路线。

## 核心能力

| 能力 | 说明 |
|------|------|
| **地址解析** | 将文本地址（如"北京天安门"）转换为精确的地理坐标 |
| **路线规划** | 支持驾车、公交、步行、骑行等多种出行方式的路线规划 |
| **多地址优化** | 对多个目的地进行最优顺序排列，减少总行程距离和时间 |
| **POI 查询** | 搜索目标区域附近的餐厅、景点、酒店、加油站等兴趣点 |
| **距离时间估算** | 计算各段路程的距离和预计耗时，含交通状况分析 |

## 架构

```
用户输入 (多个地址/地点)
       │
       ▼
┌──────────────────────┐
│   TravelMapAgent     │
│  (LangGraph ReAct)   │
│                      │
│  ┌────┐  ┌────────┐  │
│  │LLM │──│ 工具调用 │  │
│  └────┘  └────┬───┘  │
│               │      │
│  ┌────────────▼────┐ │
│  │ Amap MCP Tools  │ │
│  │ (高德地图 API)   │ │
│  └─────────────────┘ │
└──────────────────────┘
       │
       ▼
  流式文本输出 (路线/距离/导航建议)
```

### 技术栈

- **LLM**: DeepSeek (`deepseek-chat`)，通过 OpenAI 兼容 API 调用
- **工具**: 高德地图 MCP 工具 (`@amap/amap-maps-mcp-server`)
- **框架**: LangGraph ReAct Agent (`@langchain/langgraph/prebuilt`)
- **状态管理**: `MemorySaver`（内存存储，支持多轮对话）
- **流式输出**: LangGraph `streamEvents` (v2) 逐 token 流式响应

## 使用方式

### 编程接口

```typescript
import { TravelMapAgent } from "@/agents/travel-map-agent/index.js";

const agent = new TravelMapAgent("my-thread");

// 流式输出
for await (const chunk of agent.stream("帮我规划从北京到上海途经南京的驾车路线")) {
  process.stdout.write(chunk);
}

// 完整响应
const reply = await agent.invoke("北京到天津多远？");
```

### 终端对话

```bash
npx tsx src/agents/travel-map-agent/chat.ts
```

## API

### `constructor(threadId?: string)`

创建 Agent 实例。`threadId` 用于隔离不同对话的上下文，默认 `"default"`。

### `stream(message: string): AsyncGenerator<string>`

流式对话。逐 token 返回响应文本，适合终端或前端逐字显示。

### `invoke(message: string): Promise<string>`

同步对话。返回完整的响应文本。

## 典型对话示例

```
👤 你: 我明天要从北京出发，去天津、济南、青岛，帮我规划最短的驾车路线
🤖 助手: 好的，我来帮你规划这条路线...
        最优路线顺序为：
        1. 北京 → 天津（约 120km，1.5 小时）
        2. 天津 → 济南（约 300km，3 小时）
        3. 济南 → 青岛（约 360km，4 小时）
        总距离约 780km，预计总耗时约 8.5 小时（不含休息）。
        建议在济南住宿一晚，第二天再前往青岛。
```

## 文件结构

```
travel-map-agent/
├── AGENT.md    # 本文档
├── index.ts    # TravelMapAgent 类实现
└── chat.ts     # 终端对话脚本
```
