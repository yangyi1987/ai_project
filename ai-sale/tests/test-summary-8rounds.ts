import "dotenv/config";
import fs from "fs";
import path from "path";
import { SummaryMessageAgent } from "@/agents/summarization/summary_message";

const OUTPUT_FILE = path.resolve("dev/checkpointer-output.txt");

const questions = [
  "你好，我想了解一下你们的云服务器产品",
  "价格大概是多少？",
  "有没有适合小型企业的套餐？",
  "你们的数据中心在哪里？",
  "支持哪些操作系统？",
  "如何进行数据备份和恢复？",
  "安全方面有什么保障措施？",
  "如果我想升级配置，怎么操作？",
];

function formatMessage(msg: any, idx: number): string {
  const type = msg._getType?.() ?? msg.type ?? "unknown";
  let content = typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content);
  if (content.length > 500) {
    content = content.slice(0, 500) + `... (共 ${content.length} 字)`;
  }
  const id = msg.id ?? "(无id)";
  const prefix = msg.additional_kwargs?.is_remove ? "[REMOVE]" : "";
  return `  [${idx}] ${prefix}${type.padEnd(10)} id=${id}\n      ${content}`;
}

async function main() {
  const lines: string[] = [];
  const log = (s: string) => {
    lines.push(s);
    console.log(s);
  };

  log("=".repeat(80));
  log("SummaryMessageAgent — 8 轮对话测试");
  log(`时间: ${new Date().toISOString()}`);
  log("=".repeat(80));

  const agent = new SummaryMessageAgent();
  const threadId = `test-8rounds-${Date.now()}`;

  // ── 8 轮对话 ──
  for (let i = 0; i < questions.length; i++) {
    log(`\n${"─".repeat(60)}`);
    log(`第 ${i + 1} 轮对话`);
    log(`${"─".repeat(60)}`);
    log(`👤 用户: ${questions[i]}`);

    const result = await agent.ask(questions[i], threadId);

    const msgs = result.messages ?? [];
    const lastAiMsg = msgs.filter((m: any) => m.type === "ai").pop();
    const aiContent =
      typeof lastAiMsg?.content === "string" ? lastAiMsg.content : "(无)";
    const preview =
      aiContent.length > 200 ? aiContent.slice(0, 200) + "..." : aiContent;
    log(`🤖 助手: ${preview}`);
    log(`   消息总数: ${msgs.length}`);

    // 每轮结束后输出当前 state
    const state = await agent.getState(threadId);
    const stateMsgs: any[] = state.values?.messages ?? [];
    log(`   checkpoint 消息数: ${stateMsgs.length}`);

    // 检查是否有 summary 消息
    const summaryMsg = stateMsgs.find(
      (m: any) =>
        m.type === "system" &&
        typeof m.content === "string" &&
        m.content.includes("SUMMARY_MESSAGE:"),
    );
    if (summaryMsg) {
      const jsonStr = (summaryMsg.content as string).replace(
        "SUMMARY_MESSAGE:",
        "",
      );
      log(`   📋 当前 Summary: ${jsonStr}`);
    }
  }

  // ── 最终 state 详情 ──
  log(`\n${"=".repeat(80)}`);
  log("最终 Checkpointer State 详情");
  log(`${"=".repeat(80)}`);

  const finalState = await agent.getState(threadId);
  const finalMsgs: any[] = finalState.values?.messages ?? [];

  log(`\ncheckpoint.thread_id: ${threadId}`);
  log(`checkpoint.next:      ${JSON.stringify(finalState.next)}`);
  log(`checkpoint 消息数:    ${finalMsgs.length}`);
  log(`metadata:             ${JSON.stringify(finalState.metadata, null, 2)}`);

  log(`\n--- 消息列表 ---`);
  for (const [i, msg] of finalMsgs.entries()) {
    log(formatMessage(msg, i));
  }

  // ── State History ──
  log(`\n${"=".repeat(80)}`);
  log("State History (每轮 checkpoint 快照)");
  log(`${"=".repeat(80)}`);

  const history = await agent.getStateHistory(threadId);
  log(`\n共 ${history.length} 个快照\n`);

  for (const [idx, snapshot] of history.entries()) {
    const snapMsgs: any[] = snapshot.values?.messages ?? [];
    const summaryMsg = snapMsgs.find(
      (m: any) =>
        m.type === "system" &&
        typeof m.content === "string" &&
        m.content.includes("SUMMARY_MESSAGE:"),
    );
    log(
      `快照 #${idx} | 消息数: ${snapMsgs.length} | next: ${JSON.stringify(snapshot.next)} | ${summaryMsg ? "✅ 含Summary" : "—"} | ts: ${snapshot.metadata?.createdAt ?? snapshot.metadata?.source ?? ""}`,
    );
  }

  // ── 写入文件 ──
  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, lines.join("\n"), "utf-8");

  log(`\n✅ 输出已写入: ${OUTPUT_FILE}`);
}

main().catch((e) => {
  console.error("未捕获错误:", e);
  process.exit(1);
});
