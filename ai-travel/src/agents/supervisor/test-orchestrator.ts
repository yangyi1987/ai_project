/**
 * 多 Agent 协作 — 基础模块测试
 *
 * 仅测试 shared/ 模块，不依赖 MCP/LLM
 */

import type { AgentEvent, Location, RouteSegment, AgentError } from "../shared/types.js";
import { parseEventStream, collectTextFromStream } from "../shared/stream.js";

let passed = 0;
let failed = 0;

function assert(condition: boolean, msg: string) {
  if (condition) {
    console.log(`  ✓ ${msg}`);
    passed++;
  } else {
    console.error(`  ✗ ${msg}`);
    failed++;
  }
}

function section(name: string) {
  console.log(`\n${"=".repeat(50)}`);
  console.log(`  ${name}`);
  console.log(`${"=".repeat(50)}`);
}

// --- Test 1: 共享类型 ---
function testSharedTypes() {
  section("Test 1: 共享类型模块");

  const loc: Location = { name: "北京", lat: 39.9, lng: 116.4 };
  assert(loc.name === "北京", "Location 类型正确");
  assert(typeof loc.lat === "number", "Location.lat 为 number");

  const seg: RouteSegment = { from: "北京", to: "天津", distanceKm: 120 };
  assert(seg.distanceKm === 120, "RouteSegment 类型正确");

  const err: AgentError = { agent: "test", message: "err", recoverable: true };
  assert(err.recoverable === true, "AgentError 类型正确");

  const textEvent: AgentEvent = { type: "text", content: "hello" };
  const toolEvent: AgentEvent = {
    type: "tool_start",
    name: "test_tool",
    input: "{}",
  };
  assert(textEvent.type === "text", "AgentEvent text 类型正确");
  assert(toolEvent.type === "tool_start", "AgentEvent tool_start 类型正确");
}

// --- Test 2: stream 工具 ---
async function testStreamUtils() {
  section("Test 2: Stream 工具函数");

  async function* mockStream(): AsyncGenerator<AgentEvent> {
    yield { type: "text", content: "Hello " };
    yield { type: "text", content: "World" };
    yield { type: "tool_start", name: "test", input: "{}" };
    yield { type: "tool_end", name: "test", output: "result" };
  }

  const text = await collectTextFromStream(mockStream());
  assert(text === "Hello World", `collectTextFromStream: "${text}"`);

  // parseEventStream
  async function* mockRawStream(): AsyncIterable<any> {
    yield {
      event: "on_chat_model_stream",
      data: { chunk: { content: "test" } },
    };
    yield {
      event: "on_tool_start",
      name: "tool1",
      data: { input: { key: "val" } },
    };
    yield {
      event: "on_tool_end",
      name: "tool1",
      data: { output: { content: "done" } },
    };
    yield { event: "other_event", data: {} };
  }

  const events: AgentEvent[] = [];
  for await (const e of parseEventStream(mockRawStream())) {
    events.push(e);
  }
  assert(events.length === 3, `parseEventStream: ${events.length} 个事件`);
  assert(events[0].type === "text", "事件[0] = text");
  assert(events[1].type === "tool_start", "事件[1] = tool_start");
  assert(events[2].type === "tool_end", "事件[2] = tool_end");
}

// --- Test 3: parseEventStream 边界情况 ---
async function testStreamEdgeCases() {
  section("Test 3: Stream 边界情况");

  // 空 stream
  async function* emptyStream(): AsyncIterable<any> {}
  const emptyText = await collectTextFromStream(
    parseEventStream(emptyStream()),
  );
  assert(emptyText === "", "空 stream 返回空字符串");

  // 无 content 的 chunk
  async function* noContentStream(): AsyncIterable<any> {
    yield { event: "on_chat_model_stream", data: { chunk: {} } };
    yield { event: "on_chat_model_stream", data: { chunk: { content: 123 } } };
    yield {
      event: "on_chat_model_stream",
      data: { chunk: { content: "valid" } },
    };
  }
  const noContentEvents: AgentEvent[] = [];
  for await (const e of parseEventStream(noContentStream())) {
    noContentEvents.push(e);
  }
  assert(noContentEvents.length === 1, "跳过无效 chunk，仅 1 个 text 事件");
  assert(
    noContentEvents[0].type === "text" &&
      (noContentEvents[0] as Extract<AgentEvent, { type: "text" }>).content ===
        "valid",
    "只保留了有效 text 事件",
  );

  // tool input/output 各种格式
  async function* mixedToolStream(): AsyncIterable<any> {
    yield {
      event: "on_tool_start",
      name: "t1",
      data: { input: "string_input" },
    };
    yield {
      event: "on_tool_end",
      name: "t1",
      data: { output: { content: "string_output" } },
    };
    yield { event: "on_tool_end", name: "t2", data: { output: {} } };
  }
  const toolEvents: AgentEvent[] = [];
  for await (const e of parseEventStream(mixedToolStream())) {
    toolEvents.push(e);
  }
  assert(toolEvents.length === 3, "3 个 tool 事件");

  const t1Start = toolEvents[0] as Extract<
    AgentEvent,
    { type: "tool_start" }
  >;
  assert(t1Start.input === "string_input", "string input 保持原样");

  const t1End = toolEvents[1] as Extract<AgentEvent, { type: "tool_end" }>;
  assert(t1End.output === "string_output", "string content 提取正确");

  const t2End = toolEvents[2] as Extract<AgentEvent, { type: "tool_end" }>;
  assert(t2End.output === "{}", "空 output 序列化为 {}");
}

// --- 运行 ---

async function run() {
  console.log("多 Agent 协作 — 基础模块测试\n");

  testSharedTypes();
  await testStreamUtils();
  await testStreamEdgeCases();

  console.log(`\n${"=".repeat(50)}`);
  console.log(`结果: ${passed} 通过, ${failed} 失败`);
  console.log(`${"=".repeat(50)}`);

  if (failed > 0) process.exit(1);
}

run();
