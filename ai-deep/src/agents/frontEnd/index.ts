/**
 * FrontEnd MainAgent 终端交互入口
 *
 * 使用方法: tsx src/agents/frontEnd/index.ts
 * 或: npm run chat:frontend
 */

import {
  AIMessageChunk,
  HumanMessage,
  ToolMessage,
  type BaseMessage,
} from "@langchain/core/messages";
import dotenv from "dotenv";
import * as readline from "readline";

dotenv.config();

// ─── ANSI 颜色 ─────────────────────────────────────────────────────────────

const C = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  magenta: "\x1b[35m",
  red: "\x1b[31m",
  blue: "\x1b[34m",
};

function c(color: string, text: string): string {
  return `${color}${text}${C.reset}`;
}

// ─── 配置 ──────────────────────────────────────────────────────────────────

const THREAD_ID = `cli-session-${Date.now()}`;

// ─── 流式处理 ──────────────────────────────────────────────────────────────

async function handleStream(
  agent: Awaited<typeof import("./mainAgent.js")>["default"],
  input: string,
): Promise<void> {
  const stream = await agent.stream(
    { messages: [new HumanMessage(input)] },
    {
      streamMode: ["messages", "tools"],
      configurable: { thread_id: THREAD_ID },
      recursionLimit: 200,
    },
  );

  let needsNewline = false;

  for await (const chunk of stream) {
    const [mode, data] = chunk as [string, unknown];

    // ── messages 模式: [BaseMessage, metadata] ───────────────────────────
    if (mode === "messages") {
      const [message] = data as [BaseMessage, Record<string, unknown>];

      // AI 流式 token
      if (message instanceof AIMessageChunk) {
        if (typeof message.content === "string" && message.content) {
          process.stdout.write(message.content);
          needsNewline = true;
        }
      }

      // ToolMessage 结果（简要展示）
      if (message instanceof ToolMessage) {
        if (needsNewline) {
          process.stdout.write("\n");
          needsNewline = false;
        }
        const content =
          typeof message.content === "string"
            ? message.content.substring(0, 120)
            : JSON.stringify(message.content).substring(0, 120);
        process.stdout.write(c(C.dim, `\n  [工具结果] ${content}`));
      }
    }

    // ── tools 模式: 工具生命周期事件 ──────────────────────────────────────
    if (mode === "tools") {
      const toolEvent = data as {
        event: string;
        name: string;
        input?: unknown;
        output?: unknown;
      };

      if (needsNewline) {
        process.stdout.write("\n");
        needsNewline = false;
      }

      if (toolEvent.event === "on_tool_start") {
        const args = (toolEvent.input || {}) as Record<string, unknown>;

        if (toolEvent.name === "task") {
          const subAgentName =
            args.subagent_type || args.agent || args.name || "unknown";
          const taskDesc = args.description || args.task || args.input || "";
          const desc =
            typeof taskDesc === "string"
              ? taskDesc.substring(0, 100)
              : JSON.stringify(taskDesc).substring(0, 100);
          process.stdout.write(
            c(C.green, `\n  [子Agent] ${subAgentName}`) +
              c(C.dim, ` — ${desc}`),
          );
        } else {
          process.stdout.write(c(C.blue, `\n  [工具] ${toolEvent.name}`));
          if (Object.keys(args).length > 0) {
            const preview = JSON.stringify(args).substring(0, 150);
            process.stdout.write(c(C.dim, `\n         参数: ${preview}`));
          }
        }
      }

      if (toolEvent.event === "on_tool_end") {
        const output = toolEvent.output;
        const preview =
          typeof output === "string"
            ? output.substring(0, 120)
            : JSON.stringify(output ?? "").substring(0, 120);
        process.stdout.write(
          c(C.dim, `\n  [完成] ${toolEvent.name}: ${preview}`),
        );
      }
    }
  }

  if (needsNewline) {
    process.stdout.write("\n");
  }
}

// ─── REPL 主循环 ───────────────────────────────────────────────────────────

function ask(rl: readline.Interface): Promise<string> {
  return new Promise((resolve) => {
    rl.question(c(C.cyan, "你: "), (answer) => resolve(answer));
  });
}

async function main(): Promise<void> {
  console.log(
    c(C.bold, "\n🤖 前端架构师 AI 助手") + c(C.dim, "（输入 exit 退出）\n"),
  );

  const { default: mainAgent } = await import("./mainAgent.js");

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const input = await ask(rl);

    if (!input.trim()) continue;
    if (
      input.trim().toLowerCase() === "exit" ||
      input.trim().toLowerCase() === "quit"
    ) {
      console.log(c(C.dim, "\n再见！"));
      rl.close();
      break;
    }

    process.stdout.write(c(C.yellow, "\n🤖 MainAgent:\n"));
    await handleStream(mainAgent, input);
    process.stdout.write("\n");
  }
}

main().catch((err) => {
  console.error(c(C.red, `\n错误: ${err.message}`));
  process.exit(1);
});
