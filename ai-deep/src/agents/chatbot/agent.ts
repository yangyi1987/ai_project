/**
 * 可中断/恢复的 Chatbot Agent
 *
 * 基于 LangGraph StateGraph 构建，支持：
 * - Human-in-the-loop：工具调用前通过 interrupt() 暂停，等待用户审批
 * - 中断恢复：通过 PostgresSaver 持久化状态，进程中断后可恢复
 * - 线程管理：每个对话使用 thread_id 标识，可跨会话恢复
 *
 * 使用方法:
 *   const agent = await ChatbotAgent.create();
 *   const graph = agent.getGraph();
 *   // 正常调用
 *   await graph.invoke({ messages: [...] }, { configurable: { thread_id: "xxx" } });
 *   // 中断后恢复
 *   await graph.invoke(new Command({ resume: "approve" }), { configurable: { thread_id: "xxx" } });
 */

import { ChatDeepSeek } from "@langchain/deepseek";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import {
  Annotation,
  END,
  START,
  StateGraph,
  interrupt,
  messagesStateReducer,
} from "@langchain/langgraph";
import { tool } from "@langchain/core/tools";
import {
  AIMessage,
  BaseMessage,
  SystemMessage,
  ToolMessage,
} from "@langchain/core/messages";
import { z } from "zod";

// ─── 系统提示词 ─────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `你是一个友好的 AI 聊天助手，擅长与用户进行自然对话。

## 核心能力
- 回答各类知识性问题
- 协助分析和解决问题
- 提供建议和思路
- 可以使用工具来辅助回答

## 对话风格
- 简洁明了，直击要点
- 必要时使用列表、代码块等格式让内容更清晰
- 不确定的内容会坦诚说明`;

// ─── 工具定义 ───────────────────────────────────────────────────────────────

const webSearchTool = tool(
  async ({ query }: { query: string }) => {
    return (
      `关于 "${query}" 的搜索结果：\n` +
      `1. ${query} 是一个重要的技术概念\n` +
      `2. 根据最新资料，${query} 有广泛的应用场景\n` +
      `3. 更多信息可参考官方文档和相关技术社区`
    );
  },
  {
    name: "web_search",
    description:
      "搜索互联网获取最新信息。当你需要查找事实、数据或最新资讯时使用此工具。",
    schema: z.object({
      query: z.string().describe("搜索关键词"),
    }),
  },
);

const calculatorTool = tool(
  async ({ expression }: { expression: string }) => {
    try {
      const sanitized = expression.replace(/[^0-9+\-*/().%\s]/g, "");
      if (!sanitized) return "无效的表达式";
      const result = Function(`"use strict"; return (${sanitized})`)();
      return `计算结果: ${expression} = ${result}`;
    } catch {
      return `计算错误: 无法计算 "${expression}"`;
    }
  },
  {
    name: "calculator",
    description: "计算数学表达式。支持加减乘除和括号运算。",
    schema: z.object({
      expression: z.string().describe("数学表达式，例如: 2 + 3 * 4"),
    }),
  },
);

const allTools = [webSearchTool, calculatorTool];

// ─── State 定义 ─────────────────────────────────────────────────────────────

const State = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: messagesStateReducer,
  }),
});

// ─── Graph 节点 ─────────────────────────────────────────────────────────────

/**
 * agent 节点后的路由：有 tool_calls 则进入 review，否则结束
 */
function routeFromAgent(state: typeof State.State): string {
  const lastMessage = state.messages.at(-1);
  if (lastMessage instanceof AIMessage && lastMessage.tool_calls?.length) {
    return "review";
  }
  return END;
}

/**
 * 人工审批节点：使用 interrupt() 暂停执行，等待用户 approve/reject
 *
 * 调用方通过 Command({ resume: "approve" | "reject" }) 恢复
 */
async function reviewNode(state: typeof State.State) {
  const lastMessage = state.messages.at(-1) as AIMessage;

  // 暂停执行，返回中断信息给调用方
  const decision = interrupt({
    type: "tool_review",
    message: "Agent 请求执行以下工具调用，需要你的审批",
    tool_calls: lastMessage.tool_calls!.map((tc) => ({
      id: tc.id,
      name: tc.name,
      args: tc.args,
    })),
  }) as string;

  if (decision === "reject") {
    // 拒绝：为每个 tool_call 生成拒绝 ToolMessage，然后路由回 agent
    return {
      messages: lastMessage.tool_calls!.map(
        (tc) =>
          new ToolMessage({
            content: `用户拒绝了工具调用: ${tc.name}`,
            tool_call_id: tc.id!,
          }),
      ),
    };
  }

  // 批准：不修改状态，继续执行 tools 节点
  return {};
}

/**
 * review 节点后的路由：如果生成了拒绝 ToolMessage 则回 agent，否则去 tools
 */
function routeFromReview(state: typeof State.State): string {
  const lastMsg = state.messages.at(-1);
  if (lastMsg instanceof ToolMessage) {
    return "agent";
  }
  return "tools";
}

/**
 * 工具执行节点：执行 AIMessage 中的 tool_calls
 */
async function toolsNode(state: typeof State.State) {
  const lastMessage = state.messages.at(-1) as AIMessage;
  const results = await Promise.all(
    lastMessage.tool_calls!.map(async (tc) => {
      const tool = allTools.find((t) => t.name === tc.name);
      if (!tool) {
        return new ToolMessage({
          content: `未知工具: ${tc.name}`,
          tool_call_id: tc.id!,
        });
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (tool as any).invoke(tc.args);
      return new ToolMessage({
        content:
          typeof result === "string" ? result : JSON.stringify(result),
        tool_call_id: tc.id!,
      });
    }),
  );
  return { messages: results };
}

// ─── ChatbotAgent 类 ────────────────────────────────────────────────────────

interface ChatbotAgentConfig {
  apiKey?: string;
  model?: string;
  temperature?: number;
  maxRetries?: number;
  databaseUrl?: string;
}

class ChatbotAgent {
  /** 编译后的 StateGraph，类型从 StateGraph.compile() 推断 */
  private graph: unknown;
  private checkpointer: PostgresSaver;

  private constructor(graph: unknown, checkpointer: PostgresSaver) {
    this.graph = graph;
    this.checkpointer = checkpointer;
  }

  static async create(
    config: ChatbotAgentConfig = {},
  ): Promise<ChatbotAgent> {
    // PostgresSaver
    const url = config.databaseUrl ?? process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL 环境变量未设置，或传入 databaseUrl 参数");
    }
    const checkpointer = PostgresSaver.fromConnString(url);
    await checkpointer.setup();

    // Model (bindTools 返回 Runnable，用于 agent node)
    const boundModel = new ChatDeepSeek({
      apiKey: config.apiKey ?? process.env.DEEPSEEK_API_KEY,
      model: config.model ?? "deepseek-chat",
      temperature: config.temperature ?? 0.7,
      maxRetries: config.maxRetries ?? 3,
    }).bindTools(allTools);

    // Agent 节点：在闭包中捕获 boundModel，避免类型传递问题
    const agentNode = async (state: typeof State.State) => {
      const systemMessage = new SystemMessage(SYSTEM_PROMPT);
      const messages = [systemMessage, ...state.messages];
      const response = await boundModel.invoke(messages);
      return { messages: [response] };
    };

    // Build graph
    const graph = new StateGraph(State)
      .addNode("agent", agentNode)
      .addNode("review", reviewNode)
      .addNode("tools", toolsNode)
      .addEdge(START, "agent")
      .addConditionalEdges("agent", routeFromAgent)
      .addConditionalEdges("review", routeFromReview)
      .addEdge("tools", "agent")
      .compile({ checkpointer });

    return new ChatbotAgent(graph, checkpointer);
  }

  getGraph() {
    return this.graph as ReturnType<StateGraph<typeof State.State>["compile"]>;
  }

  getCheckpointer() {
    return this.checkpointer;
  }

  async destroy() {
    await this.checkpointer.end();
  }
}

export default ChatbotAgent;
