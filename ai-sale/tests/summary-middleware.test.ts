import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  HumanMessage,
  AIMessage,
  SystemMessage,
  ToolMessage,
} from "@langchain/core/messages";

import { estimateTokens, estimateMessagesTokens, filterNonSummaryMessages } from "@/agents/summarizationMessage/token-estimator";
import { validateSummaryUpdate } from "@/agents/summarizationMessage/summary-validator";
import { InMemorySummaryStore } from "@/agents/summarizationMessage/summary-store";
import { InMemoryEventLogger } from "@/agents/summarizationMessage/event-logger";
import { SummaryGenerator } from "@/agents/summarizationMessage/summary-generator";
import { createSummaryMiddleware } from "@/agents/summarizationMessage/middleware";
import type { SummaryState } from "@/agents/summarizationMessage/types";

// ─── 打印辅助 ──────────────────────────────────────────────────

function printSummary(label: string, summary: SummaryState) {
  console.log(`\n${"═".repeat(60)}`);
  console.log(`  ${label}`);
  console.log(`${"═".repeat(60)}`);
  console.log(`  user_goal     : ${summary.user_goal || "(空)"}`);
  console.log(`  current_task  : ${summary.current_task || "(空)"}`);
  console.log(`  key_topics    : [${summary.key_topics.join(", ")}]`);
  console.log(`  decisions     : ${summary.decisions.length} 条`);
  for (const d of summary.decisions) {
    console.log(`    - ${d.content} (原因: ${d.reason})`);
  }
  console.log(`  constraints   : [${summary.constraints.join(", ")}]`);
  console.log(`  open_questions: [${summary.open_questions.join(", ")}]`);
  console.log(`  version       : ${summary.summary_version}`);
  console.log(`  last_updated  : ${summary.last_updated || "(空)"}`);
  console.log(`  message_range : ${summary.message_range ? `#${summary.message_range.first_msg_index} → #${summary.message_range.last_msg_index}` : "(无)"}`);
  console.log(`${"═".repeat(60)}\n`);
}

function printMiddlewareResult(
  label: string,
  msgs: BaseMessage[],
  result: { messages?: any[] },
) {
  console.log(`\n${"─".repeat(50)}`);
  console.log(`  ${label}`);
  console.log(`${"─".repeat(50)}`);
  console.log(`  输入消息数   : ${msgs.length}`);
  console.log(`  输入消息列表 :`);
  for (const [i, m] of msgs.entries()) {
    const type = m._getType?.() ?? m.type;
    const content = typeof m.content === "string" ? m.content : JSON.stringify(m.content);
    const preview = content.length > 60 ? content.slice(0, 60) + "..." : content;
    console.log(`    [${i}] ${type}: ${preview}`);
  }

  if (!result.messages) {
    console.log(`  结果         : 未触发汇总`);
    console.log(`${"─".repeat(50)}\n`);
    return;
  }

  const removeCount = result.messages.filter(
    (m: any) => m.constructor.name === "RemoveMessage",
  ).length;
  const newMsgs = result.messages.filter(
    (m: any) => m.constructor.name !== "RemoveMessage",
  );

  console.log(`  触发汇总     : 是`);
  console.log(`  删除消息数   : ${removeCount}`);
  console.log(`  新增消息数   : ${newMsgs.length}`);

  // 提取并打印 summary
  for (const m of newMsgs) {
    if (typeof m.content === "string" && m.content.includes("SUMMARY_JSON:")) {
      try {
        const json = m.content.replace("SUMMARY_JSON:", "");
        const summary: SummaryState = JSON.parse(json);
        printSummary(`生成的 Summary (version ${summary.summary_version})`, summary);
      } catch {
        console.log(`  summary 解析失败: ${m.content.slice(0, 100)}`);
      }
    }
  }

  console.log(`${"─".repeat(50)}\n`);
}

// ─── Helpers ────────────────────────────────────────────────────

function makeSummary(overrides: Partial<SummaryState> = {}): SummaryState {
  return {
    user_goal: "",
    current_task: "",
    key_topics: [],
    decisions: [],
    constraints: [],
    open_questions: [],
    summary_version: 0,
    last_updated: "",
    ...overrides,
  };
}

/** 创建 mock LLM，可控制返回内容 */
function createMockLLM(responses: string[]) {
  let callIndex = 0;
  return {
    invoke: vi.fn(async (_prompt: string) => {
      const content = responses[callIndex % responses.length];
      callIndex++;
      return { content };
    }),
    _callCount: () => callIndex,
  };
}

/** 构建消息列表（自动带 id） */
function buildMessages(pairs: Array<{ human: string; ai: string }>) {
  const msgs: InstanceType<typeof HumanMessage | typeof AIMessage>[] = [];
  let idCounter = 0;
  for (const pair of pairs) {
    msgs.push(new HumanMessage({ content: pair.human, id: `msg-${idCounter++}` }));
    msgs.push(new AIMessage({ content: pair.ai, id: `msg-${idCounter++}` }));
  }
  return msgs;
}

// ═══════════════════════════════════════════════════════════════
// 1. Token Estimator
// ═══════════════════════════════════════════════════════════════

describe("token-estimator", () => {
  it("estimateTokens — 英文文本", () => {
    const tokens = estimateTokens("Hello world");
    expect(tokens).toBeGreaterThan(0);
    expect(tokens).toBeLessThan(10);
  });

  it("estimateTokens — 中文文本", () => {
    const tokens = estimateTokens("你好世界");
    expect(tokens).toBeGreaterThan(0);
    // 4 个中文字 ≈ 4/1.5 ≈ 3 tokens
    expect(tokens).toBeGreaterThanOrEqual(3);
  });

  it("estimateTokens — 空字符串", () => {
    expect(estimateTokens("")).toBe(0);
    expect(estimateTokens(null as any)).toBe(0);
    expect(estimateTokens(undefined as any)).toBe(0);
  });

  it("estimateMessagesTokens — 计算多条消息总 token", () => {
    const msgs = [
      new HumanMessage("你好"),
      new AIMessage("你好，有什么可以帮助你？"),
    ];
    const total = estimateMessagesTokens(msgs);
    expect(total).toBeGreaterThan(0);
  });

  it("filterNonSummaryMessages — 过滤掉 summary system 消息", () => {
    const summary = makeSummary({ user_goal: "test" });
    const msgs = [
      new HumanMessage("hello"),
      new SystemMessage({ content: `SUMMARY_JSON:${JSON.stringify(summary)}` }),
      new AIMessage("hi"),
    ];
    const filtered = filterNonSummaryMessages(msgs);
    expect(filtered).toHaveLength(2);
    expect(filtered[0].content).toBe("hello");
    expect(filtered[1].content).toBe("hi");
  });
});

// ═══════════════════════════════════════════════════════════════
// 2. Summary Validator
// ═══════════════════════════════════════════════════════════════

describe("summary-validator", () => {
  it("decisions 减少时校验失败", () => {
    const old = makeSummary({
      decisions: [
        { content: "选择方案A", reason: "性价比高", timestamp: "2026-01-01" },
      ],
    });
    const updated = makeSummary({ decisions: [] });

    const result = validateSummaryUpdate(old, updated);
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("decisions 数量减少");
  });

  it("decisions 增加时校验通过", () => {
    const old = makeSummary({
      decisions: [
        { content: "选方案A", reason: "价格低", timestamp: "2026-01-01" },
      ],
    });
    const updated = makeSummary({
      decisions: [
        { content: "选方案A", reason: "价格低", timestamp: "2026-01-01" },
        { content: "加购支持", reason: "用户需要", timestamp: "2026-01-02" },
      ],
    });

    expect(validateSummaryUpdate(old, updated).valid).toBe(true);
  });

  it("key_topics 丢失超过 50% 时校验失败", () => {
    const old = makeSummary({ key_topics: ["A", "B", "C", "D"] });
    const updated = makeSummary({ key_topics: ["X"] });

    const result = validateSummaryUpdate(old, updated);
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("key_topics 丢失过多");
  });

  it("key_topics 保留率 >= 50% 时校验通过", () => {
    const old = makeSummary({ key_topics: ["A", "B", "C", "D"] });
    const updated = makeSummary({ key_topics: ["A", "B", "E"] });

    expect(validateSummaryUpdate(old, updated).valid).toBe(true);
  });

  it("user_goal 被清空时校验失败", () => {
    const old = makeSummary({ user_goal: "了解云计算产品" });
    const updated = makeSummary({ user_goal: "" });

    const result = validateSummaryUpdate(old, updated);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("user_goal 被清空");
  });

  it("message_range 不连续时校验失败", () => {
    const old = makeSummary({
      message_range: { first_msg_index: 0, last_msg_index: 10 },
    });
    const updated = makeSummary({
      message_range: { first_msg_index: 15, last_msg_index: 20 },
    });

    const result = validateSummaryUpdate(old, updated);
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("message_range 不连续");
  });

  it("正常更新校验通过", () => {
    const old = makeSummary({
      user_goal: "了解产品",
      key_topics: ["价格", "服务"],
      message_range: { first_msg_index: 0, last_msg_index: 5 },
    });
    const updated = makeSummary({
      user_goal: "了解产品并购买",
      key_topics: ["价格", "服务", "交付"],
      message_range: { first_msg_index: 6, last_msg_index: 10 },
    });

    expect(validateSummaryUpdate(old, updated).valid).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════
// 3. SummaryStore
// ═══════════════════════════════════════════════════════════════

describe("InMemorySummaryStore", () => {
  let store: InMemorySummaryStore;

  beforeEach(() => {
    store = new InMemorySummaryStore();
  });

  it("get — 未设置时返回 undefined", async () => {
    expect(await store.get("s1")).toBeUndefined();
  });

  it("set/get — 正常读写", async () => {
    const summary = makeSummary({ user_goal: "测试", summary_version: 1 });
    await store.set("s1", summary);
    const result = await store.get("s1");
    expect(result?.user_goal).toBe("测试");
    expect(result?.summary_version).toBe(1);
  });

  it("delete — 删除后返回 undefined", async () => {
    await store.set("s1", makeSummary());
    await store.delete("s1");
    expect(await store.get("s1")).toBeUndefined();
  });

  it("多 session 隔离", async () => {
    await store.set("s1", makeSummary({ user_goal: "A" }));
    await store.set("s2", makeSummary({ user_goal: "B" }));
    expect((await store.get("s1"))?.user_goal).toBe("A");
    expect((await store.get("s2"))?.user_goal).toBe("B");
  });
});

// ═══════════════════════════════════════════════════════════════
// 4. EventLogger
// ═══════════════════════════════════════════════════════════════

describe("InMemoryEventLogger", () => {
  let logger: InMemoryEventLogger;

  beforeEach(() => {
    logger = new InMemoryEventLogger();
  });

  it("append — 记录消息并分配 message_index", async () => {
    const msgs = [
      new HumanMessage("你好"),
      new AIMessage("你好！"),
    ];
    await logger.append("s1", msgs);
    const events = await logger.getAll("s1");
    expect(events).toHaveLength(2);
    expect(events[0].message_index).toBe(1);
    expect(events[1].message_index).toBe(2);
    expect(events[0].type).toBe("human");
    expect(events[1].type).toBe("ai");
  });

  it("getRange — 按索引范围查询", async () => {
    const msgs = buildMessages([
      { human: "msg1", ai: "resp1" },
      { human: "msg2", ai: "resp2" },
      { human: "msg3", ai: "resp3" },
    ]);
    // msgs: [Human("msg1"), AI("resp1"), Human("msg2"), AI("resp2"), Human("msg3"), AI("resp3")]
    // event log indices: 1=msg1, 2=resp1, 3=msg2, 4=resp2, 5=msg3, 6=resp3
    await logger.append("s1", msgs);

    const range = await logger.getRange("s1", 3, 5);
    expect(range).toHaveLength(3); // index 3, 4, 5
    expect(range[0].content).toBe("msg2");
    expect(range[1].content).toBe("resp2");
    expect(range[2].content).toBe("msg3");
  });

  it("getLastIndex — 返回最后的索引", async () => {
    await logger.append("s1", [new HumanMessage("hi")]);
    expect(await logger.getLastIndex("s1")).toBe(1);

    await logger.append("s1", [new AIMessage("hello")]);
    expect(await logger.getLastIndex("s1")).toBe(2);
  });

  it("delete — 清空后返回空数组", async () => {
    await logger.append("s1", [new HumanMessage("hi")]);
    await logger.delete("s1");
    expect(await logger.getAll("s1")).toHaveLength(0);
    expect(await logger.getLastIndex("s1")).toBe(-1);
  });

  it("多 session 隔离", async () => {
    await logger.append("s1", [new HumanMessage("s1-msg")]);
    await logger.append("s2", [new HumanMessage("s2-msg")]);

    const s1Events = await logger.getAll("s1");
    const s2Events = await logger.getAll("s2");
    expect(s1Events).toHaveLength(1);
    expect(s2Events).toHaveLength(1);
    expect(s1Events[0].content).toBe("s1-msg");
    // s2 的 index 独立计数
    expect(s2Events[0].message_index).toBe(1);
  });
});

// ═══════════════════════════════════════════════════════════════
// 5. SummaryGenerator
// ═══════════════════════════════════════════════════════════════

describe("SummaryGenerator", () => {
  it("updateIncremental — 生成增量 summary", async () => {
    const mockLLM = createMockLLM([
      JSON.stringify(
        makeSummary({
          user_goal: "了解云计算",
          key_topics: ["云计算"],
          summary_version: 1,
          last_updated: "2026-03-31T00:00:00.000Z",
          message_range: { first_msg_index: 1, last_msg_index: 2 },
        }),
      ),
    ]);

    const generator = new SummaryGenerator({ llm: mockLLM });
    const result = await generator.updateIncremental(undefined, [
      {
        session_id: "s1",
        timestamp: "2026-03-31T00:00:00.000Z",
        type: "human",
        content: "我想了解云计算",
        message_index: 1,
      },
      {
        session_id: "s1",
        timestamp: "2026-03-31T00:00:00.000Z",
        type: "ai",
        content: "好的，请问您的具体需求？",
        message_index: 2,
      },
    ]);

    printSummary("SummaryGenerator — 增量更新结果", result);

    expect(result.user_goal).toBe("了解云计算");
    expect(result.key_topics).toContain("云计算");
    expect(result.message_range?.first_msg_index).toBe(1);
    expect(result.message_range?.last_msg_index).toBe(2);
    expect(mockLLM.invoke).toHaveBeenCalledTimes(1);
  });

  it("updateIncremental — 兼容 markdown 代码块包裹", async () => {
    const mockLLM = createMockLLM([
      "```json\n" +
        JSON.stringify(
          makeSummary({
            user_goal: "测试",
            summary_version: 1,
            last_updated: "2026-03-31T00:00:00.000Z",
          }),
        ) +
        "\n```",
    ]);

    const generator = new SummaryGenerator({ llm: mockLLM });
    const result = await generator.updateIncremental(
      makeSummary(),
      [
        {
          session_id: "s1",
          timestamp: "2026-03-31T00:00:00.000Z",
          type: "human",
          content: "测试",
          message_index: 1,
        },
      ],
    );

    expect(result.user_goal).toBe("测试");
  });

  it("rebuild — 全量重建", async () => {
    const mockLLM = createMockLLM([
      JSON.stringify(
        makeSummary({
          user_goal: "购买云服务",
          key_topics: ["云服务", "价格"],
          summary_version: 0,
          last_updated: "2026-03-31T00:00:00.000Z",
          message_range: { first_msg_index: 1, last_msg_index: 4 },
        }),
      ),
    ]);

    const generator = new SummaryGenerator({ llm: mockLLM });
    const events = [
      { session_id: "s1", timestamp: "", type: "human" as const, content: "我想买云服务", message_index: 1 },
      { session_id: "s1", timestamp: "", type: "ai" as const, content: "好的", message_index: 2 },
      { session_id: "s1", timestamp: "", type: "human" as const, content: "多少钱", message_index: 3 },
      { session_id: "s1", timestamp: "", type: "ai" as const, content: "100元/月", message_index: 4 },
    ];
    const result = await generator.rebuild(events);

    printSummary("SummaryGenerator — 全量重建结果", result);

    expect(result.user_goal).toBe("购买云服务");
    expect(result.key_topics).toContain("云服务");
    expect(result.summary_version).toBe(0);
  });

  it("rebuild — 空事件抛错", async () => {
    const mockLLM = createMockLLM(["{}"]);
    const generator = new SummaryGenerator({ llm: mockLLM });
    await expect(generator.rebuild([])).rejects.toThrow("全量重建需要至少一条事件记录");
  });
});

// ═══════════════════════════════════════════════════════════════
// 6. Middleware 集成测试
// ═══════════════════════════════════════════════════════════════

describe("createSummaryMiddleware — 集成测试", () => {
  /** 创建标准 summary JSON 响应 */
  function summaryJSON(overrides: Partial<SummaryState> = {}) {
    return JSON.stringify(
      makeSummary({
        user_goal: "了解产品",
        key_topics: ["产品", "价格"],
        summary_version: 1,
        last_updated: new Date().toISOString(),
        message_range: { first_msg_index: 1, last_msg_index: 20 },
        ...overrides,
      }),
    );
  }

  it("消息数未达阈值时不触发汇总", async () => {
    const mockLLM = createMockLLM([summaryJSON()]);
    const middleware = createSummaryMiddleware({
      llm: mockLLM,
      trigger: { maxMessages: 20, maxTokens: 10000, cooldown: 0 },
    });

    // 取 afterModel hook
    const afterModel = (middleware as any).afterModel;
    const msgs = buildMessages([
      { human: "你好", ai: "你好！" },
      { human: "介绍下产品", ai: "我们的产品..." },
    ]);

    const result = await afterModel({ messages: msgs });
    printMiddlewareResult("未达阈值 — 不应触发", msgs, result);
    expect(result).toEqual({});
    expect(mockLLM.invoke).not.toHaveBeenCalled();
  });

  it("消息数超过阈值时触发汇总", async () => {
    const mockLLM = createMockLLM([summaryJSON()]);
    const middleware = createSummaryMiddleware({
      llm: mockLLM,
      trigger: { maxMessages: 4, maxTokens: 10000, cooldown: 0 },
      window: { keepRounds: 2, maxTokens: 5000 },
    });

    const afterModel = (middleware as any).afterModel;
    // 6 条消息 (3 rounds × 2)，超过 maxMessages=4
    const msgs = buildMessages([
      { human: "你好", ai: "你好！" },
      { human: "介绍产品", ai: "好的" },
      { human: "多少钱", ai: "100元" },
    ]);

    const result = await afterModel({ messages: msgs });

    printMiddlewareResult("超过阈值 — 触发汇总", msgs, result);

    // 应该调用了 LLM 生成 summary
    expect(mockLLM.invoke).toHaveBeenCalledTimes(1);

    // 结果应包含 RemoveMessage 和新 SystemMessage
    expect(result.messages).toBeDefined();
    expect(result.messages.length).toBeGreaterThan(0);

    // 最后一条应该是 SUMMARY_JSON: 的 SystemMessage
    const lastMsg = result.messages[result.messages.length - 1];
    expect(lastMsg.content).toContain("SUMMARY_JSON:");
  });

  it("保留最近 N 轮，删除旧轮次", async () => {
    const mockLLM = createMockLLM([summaryJSON()]);
    const middleware = createSummaryMiddleware({
      llm: mockLLM,
      trigger: { maxMessages: 4, maxTokens: 10000, cooldown: 0 },
      window: { keepRounds: 1, maxTokens: 5000 },
    });

    const afterModel = (middleware as any).afterModel;
    // 5 轮对话
    const msgs = buildMessages([
      { human: "r1", ai: "a1" },
      { human: "r2", ai: "a2" },
      { human: "r3", ai: "a3" },
      { human: "r4", ai: "a4" },
      { human: "r5", ai: "a5" },
    ]);

    const result = await afterModel({ messages: msgs });
    printMiddlewareResult("轮次裁剪 — keepRounds=1", msgs, result);
    const removeMsgs = result.messages.filter(
      (m: any) => m.constructor.name === "RemoveMessage",
    );

    // keepRounds=1，应删除前 4 轮 (8 条消息)
    expect(removeMsgs.length).toBe(8);
  });

  it("LLM 生成失败时不更新、不崩溃", async () => {
    const mockLLM = {
      invoke: vi.fn(async () => {
        throw new Error("LLM error");
      }),
    };

    const middleware = createSummaryMiddleware({
      llm: mockLLM,
      trigger: { maxMessages: 2, maxTokens: 100, cooldown: 0 },
    });

    const afterModel = (middleware as any).afterModel;
    const msgs = buildMessages([
      { human: "你好", ai: "你好" },
      { human: "价格", ai: "100" },
    ]);

    // 不应抛错
    const result = await afterModel({ messages: msgs });
    printMiddlewareResult("LLM 失败 — 容错回退", msgs, result);
    expect(result).toEqual({});
  });

  it("LLM 返回非法 JSON 时不更新", async () => {
    const mockLLM = createMockLLM(["this is not json"]);
    const middleware = createSummaryMiddleware({
      llm: mockLLM,
      trigger: { maxMessages: 2, maxTokens: 100, cooldown: 0 },
    });

    const afterModel = (middleware as any).afterModel;
    const msgs = buildMessages([
      { human: "你好", ai: "你好" },
      { human: "价格", ai: "100" },
    ]);

    const result = await afterModel({ messages: msgs });
    printMiddlewareResult("非法 JSON — 容错回退", msgs, result);
    expect(result).toEqual({});
  });

  it("校验失败时保留旧 summary", async () => {
    // 第一次调用：生成合法 summary
    // 第二次调用：生成一个会校验失败的 summary（user_goal 被清空）
    const mockLLM = createMockLLM([
      summaryJSON({ user_goal: "了解产品", summary_version: 1 }),
      summaryJSON({ user_goal: "", summary_version: 2 }), // user_goal 被清空
    ]);

    const middleware = createSummaryMiddleware({
      llm: mockLLM,
      trigger: { maxMessages: 2, maxTokens: 100, cooldown: 0 },
    });

    const afterModel = (middleware as any).afterModel;
    const msgs1 = buildMessages([
      { human: "你好", ai: "你好" },
      { human: "价格", ai: "100" },
    ]);

    // 第一次：正常触发
    const result1 = await afterModel({ messages: msgs1 });
    printMiddlewareResult("校验测试 — 第一次（正常）", msgs1, result1);
    expect(result1.messages).toBeDefined();

    // 第二次：用更多消息触发
    const msgs2 = buildMessages([
      { human: "你好", ai: "你好" },
      { human: "价格", ai: "100" },
      { human: "服务", ai: "好的" },
      { human: "更多", ai: "嗯" },
    ]);

    const result2 = await afterModel({ messages: msgs2 });
    printMiddlewareResult("校验测试 — 第二次（应失败）", msgs2, result2);
    // 校验失败（user_goal 被清空），返回空
    expect(result2).toEqual({});
  });

  it("包含 ToolMessage 的轮次整体保留", async () => {
    const mockLLM = createMockLLM([summaryJSON()]);
    const middleware = createSummaryMiddleware({
      llm: mockLLM,
      trigger: { maxMessages: 4, maxTokens: 10000, cooldown: 0 },
      window: { keepRounds: 1, maxTokens: 5000 },
    });

    const afterModel = (middleware as any).afterModel;

    // 模拟一个包含 tool 调用的完整轮次
    const msgs = [
      new HumanMessage({ content: "查一下产品A", id: "h1" }),
      new AIMessage({ content: "", id: "a1", tool_calls: [{ name: "search", args: { q: "A" } }] }),
      new ToolMessage({ content: '{"name":"产品A","price":100}', tool_call_id: "a1", id: "t1" }),
      new AIMessage({ content: "产品A价格100元", id: "a2" }),
      // 第二轮
      new HumanMessage({ content: "再查产品B", id: "h2" }),
      new AIMessage({ content: "产品B价格200元", id: "a3" }),
    ];

    const result = await afterModel({ messages: msgs });
    printMiddlewareResult("ToolMessage 轮次完整性", msgs, result);
    const removedIds = result.messages
      .filter((m: any) => m.constructor.name === "RemoveMessage")
      .map((m: any) => m.id);

    // keepRounds=1，第二轮 (h2, a3) 保留
    // 第一轮 (h1, a1, t1, a2) 应被删除（4 条一起）
    expect(removedIds).toContain("h1");
    expect(removedIds).toContain("a1");
    expect(removedIds).toContain("t1");
    expect(removedIds).toContain("a2");
    // 第二轮不应被删除
    expect(removedIds).not.toContain("h2");
    expect(removedIds).not.toContain("a3");
  });

  it("cooldown 机制阻止频繁触发", async () => {
    const mockLLM = createMockLLM([summaryJSON()]);
    const middleware = createSummaryMiddleware({
      llm: mockLLM,
      trigger: { maxMessages: 2, maxTokens: 100, cooldown: 10 },
    });

    const afterModel = (middleware as any).afterModel;

    // 第一次触发
    const msgs1 = buildMessages([
      { human: "你好", ai: "你好" },
      { human: "价格", ai: "100" },
    ]);
    const result1 = await afterModel({ messages: msgs1 });
    printMiddlewareResult("cooldown — 第一次触发", msgs1, result1);
    expect(result1.messages).toBeDefined();
    expect(mockLLM.invoke).toHaveBeenCalledTimes(1);

    // 第二次：消息数没增长超过 cooldown，不应触发
    const msgs2 = buildMessages([
      { human: "你好", ai: "你好" },
      { human: "价格", ai: "100" },
      { human: "服务", ai: "好" },
    ]);
    const result2 = await afterModel({ messages: msgs2 });
    printMiddlewareResult("cooldown — 第二次（应被阻止）", msgs2, result2);
    expect(result2).toEqual({});
    expect(mockLLM.invoke).toHaveBeenCalledTimes(1); // 还是只调了 1 次
  });
});
