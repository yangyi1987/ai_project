# Travel Route Agent - 最优路线规划助手

## 概述

TravelRouteAgent 是一个基于 TSP 优化算法的旅行路线规划助手。通过算法确定最优访问顺序，避免绕路和回头路。支持环线（返回起点）和单向线路两种模式。

## 核心能力

| 能力 | 说明 |
|------|------|
| **TSP 路线优化** | 最近邻启发式 + 2-opt 局部搜索，基于真实地理坐标计算最优访问顺序 |
| **环线规划** | 起点即终点，自动选择最优起点，形成闭合环线 |
| **单向线路** | 指定起点，不返回起点，规划最短单向路径 |
| **地理编码** | 通过高德地图 API 将地址转换为精确坐标 |
| **详细路线** | 搭配 Amap/12306 MCP 工具获取驾车/高铁详细路线 |

## 架构

```
用户输入 (地点列表 + 路线类型)
       │
       ▼
┌──────────────────────────────┐
│     TravelRouteAgent         │
│     (LangGraph ReAct)        │
│                              │
│  ┌────┐    ┌──────────────┐  │
│  │LLM │────│ optimize_route│  │ ← TSP 算法确定最优顺序
│  └────┘    └──────┬───────┘  │
│     │              │         │
│     │   ┌──────────▼──────┐  │
│     │   │ Amap MCP Tools  │  │ ← 详细路线（距离、时间、途经）
│     │   │ 12306 MCP Tools │  │ ← 高铁班次查询
│     │   └─────────────────┘  │
└──────────────────────────────┘
       │
       ▼
  最优路线 + 详细行程 + 流程图
```

### 算法流程

1. **地理编码**：调用 Amap REST API 获取所有地点坐标
2. **距离矩阵**：Haversine 公式计算 N×N 球面距离
3. **最近邻 TSP**：从每个起点贪心求解，取最优
4. **2-opt 优化**：局部搜索改进，交换子路径减少总距离
5. **路线输出**：有序地点 + 各段距离 + 总距离

### 技术栈

- **LLM**: DeepSeek (`deepseek-chat`)
- **优化算法**: 自定义 TSP（最近邻 + 2-opt）
- **工具**: 高德地图 MCP + 12306 MCP + optimize_route
- **框架**: LangGraph ReAct Agent
- **流式输出**: LangGraph `streamEvents` (v2)

## 使用方式

### 编程接口

```typescript
import { TravelRouteAgent } from "@/agents/travel-route-agent/index.js";

const agent = new TravelRouteAgent("my-thread");

// 流式输出
for await (const evt of agent.stream("帮我规划北京、天津、济南、青岛的环线")) {
  console.log(evt);
}

// 完整响应
const reply = await agent.invoke("规划从北京出发去西安、成都的单向线路");
```

### 终端对话

```bash
npx tsx src/agents/travel-route-agent/chat.ts
```

## 文件结构

```
travel-route-agent/
├── AGENT.md       # 本文档
├── optimizer.ts   # TSP 优化算法核心
├── tools.ts       # optimize_route LangChain Tool
├── prompt.ts      # 系统提示词
├── index.ts       # TravelRouteAgent 类
└── chat.ts        # 终端对话脚本
```
