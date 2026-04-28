import { describe, it, expect } from "vitest";
import { RagAgent } from "@/agents/rag/rag_agent";

describe("RagAgent multi-turn conversation", () => {
  it("should maintain conversation history across multiple turns", { timeout: 120_000 }, async () => {
    const agent = await RagAgent.create();
    const threadId = agent.getSessionId();

    // 第 1 轮
    const r1 = await agent.ask("我叫小明，我是一名前端工程师");
    console.log("=== 第 1 轮 ===");
    console.log("Answer:", r1.answer);

    // 第 2 轮
    const r2 = await agent.ask("我叫什么名字？我的职业是什么？");
    console.log("\n=== 第 2 轮 ===");
    console.log("Answer:", r2.answer);
    expect(r2.answer).toContain("小明");

    // 第 3 轮
    const r3 = await agent.ask("帮我推荐一个适合前端工程师学习的技术");
    console.log("\n=== 第 3 轮 ===");
    console.log("Answer:", r3.answer.slice(0, 100) + "...");

    // 打印最终 checkpoint 完整数据结构
    const state = await agent.getAgent().getState({
      configurable: { thread_id: threadId },
    });

    console.log("\n========== Checkpointer 完整数据结构 ==========\n");

    // 1. 顶层字段
    console.log("--- 顶层字段 ---");
    console.log("createdAt:", state.createdAt);
    console.log("next:", JSON.stringify(state.next, null, 2));
    console.log("parentConfig:", JSON.stringify(state.parentConfig, null, 2));
    console.log("metadata:", JSON.stringify(state.metadata, null, 2));
    console.log("tasks:", JSON.stringify(state.tasks, null, 2));
    console.log("config:", JSON.stringify(state.config, null, 2));

    // 2. values（状态值）完整结构
    console.log("\n--- state.values 完整结构 ---");
    console.log("values keys:", Object.keys(state.values));
    console.log("messages 总数:", state.values.messages.length);

    for (let i = 0; i < state.values.messages.length; i++) {
      const msg = state.values.messages[i];
      console.log(`\n  [Message ${i}]`);
      console.log("    type:", msg.constructor.name);
      console.log("    _getType():", msg._getType?.());
      console.log("    id:", (msg as any).id);
      console.log("    name:", (msg as any).name);
      console.log("    additional_kwargs:", JSON.stringify((msg as any).additional_kwargs, null, 4));
      console.log("    response_metadata:", JSON.stringify((msg as any).response_metadata, null, 4));

      // content 完整输出
      const content = typeof msg.content === "string"
        ? msg.content
        : JSON.stringify(msg.content, null, 2);
      console.log("    content:", content);
    }

    // 3. 打印完整 checkpoint 历史记录的详细数据
    console.log("\n--- Checkpoint 历史记录（完整） ---");
    const historyIter = agent.getAgent().getStateHistory({
      configurable: { thread_id: threadId },
    });
    let idx = 0;
    for await (const snapshot of historyIter) {
      idx++;
      console.log(`\n  [Checkpoint #${idx}]`);
      console.log("    createdAt:", snapshot.createdAt);
      console.log("    next:", JSON.stringify(snapshot.next));
      console.log("    metadata:", JSON.stringify(snapshot.metadata, null, 4));
      console.log("    parentConfig:", JSON.stringify(snapshot.parentConfig, null, 4));
      console.log("    config:", JSON.stringify(snapshot.config, null, 4));
      console.log("    tasks:", JSON.stringify(snapshot.tasks, null, 4));
      console.log("    values.messages.length:", snapshot.values.messages.length);
      for (let j = 0; j < snapshot.values.messages.length; j++) {
        const m = snapshot.values.messages[j];
        const role = m._getType?.() ?? "unknown";
        const c = typeof m.content === "string" ? m.content : JSON.stringify(m.content);
        console.log(`      msg[${j}] ${role}: ${c.length > 80 ? c.slice(0, 80) + "..." : c}`);
      }
    }
    console.log("\n共", idx, "个 checkpoint");

    expect(state.values.messages.length).toBeGreaterThanOrEqual(6);
  });
});
