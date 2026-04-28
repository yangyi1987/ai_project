/**
 * Chatbot 终端交互入口 — 支持中断/恢复
 *
 * 功能:
 *   - 流式输出 AI 回复
 *   - 工具调用审批（approve/reject）
 *   - 通过 thread_id 恢复之前的对话
 *   - 显示对话历史
 *
 * 使用方法:
 *   tsx src/agents/chatbot/chat.ts
 *   npm run chat:chatbot
 *
 * 命令:
 *   approve / y  — 批准工具调用
 *   reject / n   — 拒绝工具调用
 *   resume <id>  — 恢复之前的对话线程
 *   history      — 查看当前对话历史
 *   exit / quit  — 退出
 */

import {
  AIMessageChunk,
  HumanMessage,
  ToolMessage,
  type BaseMessage,
} from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import * as dotenv from "dotenv";
import * as readline from "readline";
import ChatbotAgent from "./agent.js";

dotenv.config();

// ─── ANSI 颜色 ─────────────────────────────────────────────────────────────

const C = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
};

function c(color: string, text: string): string {
  return `${color}${text}${C.reset}`;
}

// ─── 会话状态 ───────────────────────────────────────────────────────────────

let threadId = `chatbot-${Date.now()}`;

function getConfig() {
  return { configurable: { thread_id: threadId } };
}

// ─── 图类型别名 ─────────────────────────────────────────────────────────────

type Graph = ReturnType<ChatbotAgent["getGraph"]>;

// ─── 流式输出处理 ──────────────────────────────────────────────────────────

async function handleStream(
  graph: Graph,
  input: unknown,
): Promise<void> {
  const stream = await graph.stream(input as Parameters<Graph["stream"]>[0], {
    streamMode: ["messages"],
    ...getConfig(),
    recursionLimit: 50,
  });

  let needsNewline = false;

  for await (const chunk of stream) {
    const [, data] = chunk as unknown as [string, unknown];
    const [message] = data as [BaseMessage, Record<string, unknown>];

    if (message instanceof AIMessageChunk) {
      if (typeof message.content === "string" && message.content) {
        process.stdout.write(message.content);
        needsNewline = true;
      }
      // 工具调用开始
      if (message.tool_call_chunks?.length) {
        for (const tc of message.tool_call_chunks) {
          if (tc.name) {
            if (needsNewline) {
              process.stdout.write("\n");
              needsNewline = false;
            }
            process.stdout.write(c(C.blue, `\n  [准备调用] ${tc.name}`));
          }
        }
      }
    }

    if (message instanceof ToolMessage) {
      if (needsNewline) {
        process.stdout.write("\n");
        needsNewline = false;
      }
      const content =
        typeof message.content === "string"
          ? message.content.substring(0, 200)
          : JSON.stringify(message.content).substring(0, 200);
      process.stdout.write(c(C.dim, `\n  [工具结果] ${content}`));
      needsNewline = true;
    }
  }

  if (needsNewline) {
    process.stdout.write("\n");
  }
}

// ─── 中断检测与处理 ─────────────────────────────────────────────────────────

async function checkAndHandleInterrupt(
  graph: Graph,
  rl: readline.Interface,
): Promise<boolean> {
  const state = await graph.getState(getConfig());

  // 检查是否有待处理的中断任务
  const pendingTasks =
    state.tasks?.filter((t) => t.interrupts?.length) ?? [];
  if (pendingTasks.length === 0) return false;

  // 显示中断信息
  for (const task of pendingTasks) {
    for (const interruptObj of task.interrupts ?? []) {
      const value = interruptObj.value as {
        type?: string;
        message?: string;
        tool_calls?: Array<{ name: string; args: Record<string, unknown> }>;
      };

      console.log(
        c(C.magenta, "\n⚠️  执行中断 — Agent 请求执行工具调用:"),
      );
      console.log(c(C.dim, "─────────────────────────────"));

      if (value?.tool_calls) {
        for (let i = 0; i < value.tool_calls.length; i++) {
          const tc = value.tool_calls[i];
          console.log(
            c(C.bold, `  ${i + 1}. ${tc.name}`) +
              c(C.dim, `(${JSON.stringify(tc.args)})`),
          );
        }
      }

      console.log(c(C.dim, "─────────────────────────────"));
    }
  }

  // 等待用户审批
  const answer = await ask(rl, c(C.cyan, "批准? (approve/y | reject/n): "));

  const decision =
    answer.trim().toLowerCase() === "approve" ||
    answer.trim().toLowerCase() === "y"
      ? "approve"
      : "reject";

  if (decision === "reject") {
    console.log(c(C.red, "\n  ✗ 已拒绝工具调用\n"));
  } else {
    console.log(c(C.green, "\n  ✓ 已批准，继续执行...\n"));
  }

  // 恢复执行
  process.stdout.write(c(C.yellow, "🤖 "));
  await handleStream(graph, new Command({ resume: decision }));

  // 恢复后可能还有新的中断，递归处理
  await checkAndHandleInterrupt(graph, rl);

  return true;
}

// ─── 对话历史 ───────────────────────────────────────────────────────────────

async function showHistory(graph: Graph): Promise<void> {
  const state = await graph.getState(getConfig());
  const messages = (state.values?.messages ?? []) as BaseMessage[];

  if (messages.length === 0) {
    console.log(c(C.dim, "  (无历史记录)"));
    return;
  }

  for (const msg of messages) {
    if (msg instanceof HumanMessage) {
      console.log(c(C.cyan, `  你: ${msg.content}`));
    } else {
      const content =
        typeof msg.content === "string"
          ? msg.content.substring(0, 100)
          : JSON.stringify(msg.content).substring(0, 100);
      if (msg instanceof ToolMessage) {
        console.log(c(C.dim, `  [工具] ${content}`));
      } else {
        console.log(c(C.yellow, `  🤖: ${content}`));
      }
    }
  }
}

// ─── 恢复线程 ───────────────────────────────────────────────────────────────

async function resumeThread(
  graph: Graph,
  newThreadId: string,
  rl: readline.Interface,
): Promise<void> {
  threadId = newThreadId;
  console.log(c(C.green, `\n  已切换到线程: ${threadId}`));

  // 检查是否有待处理的中断
  const hadInterrupt = await checkAndHandleInterrupt(graph, rl);
  if (!hadInterrupt) {
    const state = await graph.getState(getConfig());
    const msgCount = (state.values?.messages ?? []) as BaseMessage[];
    console.log(c(C.dim, `  当前对话有 ${msgCount.length} 条消息`));
  }
}

// ─── REPL 工具函数 ─────────────────────────────────────────────────────────

function ask(rl: readline.Interface, prompt: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => resolve(answer));
  });
}

// ─── 主函数 ─────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log(
    c(C.bold, "\n🤖 Chatbot AI 助手 (支持中断/恢复)") +
      c(C.dim, "（输入 exit 退出）\n"),
  );

  console.log(c(C.dim, "正在初始化 Postgres checkpointer..."));
  const chatbot = await ChatbotAgent.create();
  const graph = chatbot.getGraph();
  console.log(c(C.green, "初始化完成\n"));

  console.log(c(C.dim, `  线程 ID: ${threadId}`));
  console.log(
    c(C.dim, `  可使用 "resume <thread_id>" 恢复之前的对话\n`),
  );

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const input = await ask(rl, c(C.cyan, "你: "));

    if (!input.trim()) continue;

    const trimmed = input.trim().toLowerCase();

    if (trimmed === "exit" || trimmed === "quit") {
      console.log(
        c(C.dim, `\n  线程 ID: ${threadId}（可用此 ID 恢复对话）`),
      );
      console.log(c(C.dim, "\n再见！"));
      rl.close();
      await chatbot.destroy();
      break;
    }

    // 显示历史
    if (trimmed === "history") {
      await showHistory(graph);
      continue;
    }

    // 恢复线程
    if (trimmed.startsWith("resume ")) {
      const newThreadId = input.trim().slice(7).trim();
      if (!newThreadId) {
        console.log(c(C.red, "  用法: resume <thread_id>"));
        continue;
      }
      await resumeThread(graph, newThreadId, rl);
      continue;
    }

    // 正常对话
    process.stdout.write(c(C.yellow, "\n🤖 "));
    await handleStream(graph, { messages: [new HumanMessage(input)] });
    process.stdout.write("\n");

    // 检查是否有中断
    await checkAndHandleInterrupt(graph, rl);
  }
}

main().catch((err) => {
  console.error(c(C.red, `\n错误: ${err.message}`));
  process.exit(1);
});
