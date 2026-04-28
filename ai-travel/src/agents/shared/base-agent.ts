import { createLLM, createQwenLLM } from "@/services/llm.js";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { MemorySaver } from "@langchain/langgraph";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { parseEventStream } from "./stream.js";
import type { AgentEvent } from "./types.js";

/**
 * Agent 基础配置
 */
export interface AgentConfig {
  threadId?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tools: any[];
  systemPrompt: string;
}

/**
 * 所有 Travel Agent 的基类
 * 统一 stream / invoke / 配置管理
 */
export abstract class BaseTravelAgent {
  protected graph;
  protected threadId: string;

  constructor(config: AgentConfig) {
    const llm = createLLM() || createQwenLLM();
    this.threadId = config.threadId ?? "default";

    this.graph = createReactAgent({
      llm,
      tools: config.tools,
      messageModifier: config.systemPrompt,
      checkpointer: new MemorySaver(),
    });
  }

  protected getConfig() {
    return {
      configurable: { thread_id: this.threadId },
      version: "v2" as const,
      recursionLimit: 100,
    };
  }

  /**
   * 流式对话，逐步返回 Agent 事件
   */
  async *stream(message: string): AsyncGenerator<AgentEvent> {
    const eventStream = this.graph.streamEvents(
      { messages: [new HumanMessage(message)] },
      this.getConfig(),
    );
    yield* parseEventStream(eventStream);
  }

  /**
   * 流式对话，携带系统上下文注入
   */
  async *streamWithContext(
    message: string,
    systemContext: string,
    extraConfig?: Record<string, unknown>,
  ): AsyncGenerator<AgentEvent> {
    const eventStream = this.graph.streamEvents(
      {
        messages: [new SystemMessage(systemContext), new HumanMessage(message)],
      },
      { ...this.getConfig(), ...extraConfig },
    );
    yield* parseEventStream(eventStream);
  }

  /**
   * 流式对话，多条消息
   */
  async *streamMessages(messages: string[]): AsyncGenerator<AgentEvent> {
    const humanMessages = messages.map((msg) => new HumanMessage(msg));
    const eventStream = this.graph.streamEvents(
      { messages: humanMessages },
      this.getConfig(),
    );
    yield* parseEventStream(eventStream);
  }

  /**
   * 同步调用，返回最后一条消息的文本
   */
  async invoke(message: string): Promise<string> {
    const result = await this.graph.invoke(
      { messages: [new HumanMessage(message)] },
      { configurable: { thread_id: this.threadId }, recursionLimit: 100 },
    );

    const messages = result.messages;
    const lastMsg = messages[messages.length - 1];
    return typeof lastMsg.content === "string"
      ? lastMsg.content
      : JSON.stringify(lastMsg.content);
  }
}
