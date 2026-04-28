import * as readline from "readline";
import type { AgentEvent } from "./index.js";

// ANSI 颜色
const C = {
  dim: "\x1b[2m",
  bold: "\x1b[1m",
  reset: "\x1b[0m",
  cyan: "\x1b[36m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  magenta: "\x1b[35m",
};

function formatToolInput(input: string): string {
  try {
    const obj = JSON.parse(input);
    return Object.entries(obj)
      .map(([k, v]) => `  ${k}: ${v}`)
      .join("\n");
  } catch {
    return `  ${input}`;
  }
}

function formatToolOutput(output: string, maxLen = 300): string {
  const shortened = output.length > maxLen
    ? output.slice(0, maxLen) + "..."
    : output;
  try {
    const obj = JSON.parse(shortened);
    return JSON.stringify(obj, null, 2)
      .split("\n")
      .map((l) => `  ${l}`)
      .join("\n");
  } catch {
    return `  ${shortened}`;
  }
}

async function main() {
  console.log("正在初始化出行交通助手，请稍候...");

  const { TravelTransportationAgent } = await import("./index.js");
  const agent = new TravelTransportationAgent();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  rl.on("close", () => {
    console.log(`\n${C.reset}再见！\n`);
    process.exit(0);
  });

  const ask = (prompt: string): Promise<string> =>
    new Promise((resolve) => rl.question(prompt, resolve));

  console.log(`\n${C.bold}${C.cyan}🚗 出行交通助手（小红书）${C.reset}`);
  console.log("通过小红书用户的真实经验查询交通方案\n");

  while (true) {
    const message = await ask(`${C.bold}💬 您的问题:${C.reset} `);

    if (!message.trim()) {
      console.log(`${C.yellow}请输入您的问题${C.reset}\n`);
      continue;
    }

    process.stdout.write(`${C.bold}🤖 助手:${C.reset} `);

    try {
      for await (const evt of agent.stream(message.trim())) {
        renderEvent(evt);
      }
    } catch (err) {
      process.stdout.write(
        `\n${C.yellow}[错误] ${(err as Error).message}${C.reset}`,
      );
    }

    console.log(`\n\n${C.dim}────────────────────────────────${C.reset}\n`);
  }
}

function renderEvent(evt: AgentEvent) {
  switch (evt.type) {
    case "text":
      process.stdout.write(evt.content);
      break;

    case "tool_start":
      process.stdout.write(
        `\n${C.dim}┌─ 🔧 调用工具: ${C.cyan}${evt.name}${C.dim}${C.reset}\n`,
      );
      process.stdout.write(
        `${C.dim}│ 输入参数:${C.reset}\n${C.dim}${formatToolInput(evt.input)}${C.reset}\n`,
      );
      break;

    case "tool_end":
      process.stdout.write(
        `${C.dim}│ 返回结果:${C.reset}\n${C.dim}${formatToolOutput(evt.output)}${C.reset}\n`,
      );
      process.stdout.write(
        `${C.dim}└─ 完成${C.reset}\n${C.bold}🤖 助手:${C.reset} `,
      );
      break;
  }
}

main().catch((err) => {
  console.error("启动失败:", err);
  process.exit(1);
});
