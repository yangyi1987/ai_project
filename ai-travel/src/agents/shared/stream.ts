import type { AgentEvent } from "./types.js";

/**
 * 统一的流事件解析工具函数
 * 从 LangGraph streamEvents 中提取 text / tool_start / tool_end 事件
 */
export async function* parseEventStream(
  eventStream: AsyncIterable<any>,
): AsyncGenerator<AgentEvent> {
  for await (const event of eventStream) {
    // LLM 文本 token
    if (event.event === "on_chat_model_stream") {
      const chunk = event.data?.chunk;
      if (chunk?.content && typeof chunk.content === "string") {
        yield { type: "text", content: chunk.content };
      }
    }

    // 工具调用开始
    if (event.event === "on_tool_start") {
      yield {
        type: "tool_start",
        name: event.name ?? "unknown",
        input:
          typeof event.data?.input === "string"
            ? event.data.input
            : JSON.stringify(event.data?.input ?? {}),
      };
    }

    // 工具调用结束
    if (event.event === "on_tool_end") {
      yield {
        type: "tool_end",
        name: event.name ?? "unknown",
        output:
          typeof event.data?.output?.content === "string"
            ? event.data.output.content
            : JSON.stringify(event.data?.output ?? {}),
      };
    }
  }
}

/**
 * 从流事件中收集全部文本
 */
export async function collectTextFromStream(
  stream: AsyncGenerator<AgentEvent>,
): Promise<string> {
  let text = "";
  for await (const event of stream) {
    if (event.type === "text") {
      text += event.content;
    }
  }
  return text;
}
