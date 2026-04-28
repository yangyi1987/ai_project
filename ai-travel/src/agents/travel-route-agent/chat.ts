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

function formatToolOutput(output: string, maxLen = 200): string {
  const shortened =
    output.length > maxLen ? output.slice(0, maxLen) + "..." : output;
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
  console.log("正在初始化路线优化助手，请稍候...");

  const { TravelRouteAgent } = await import("./index.js");
  const agent = new TravelRouteAgent();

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

  console.log(`\n${C.bold}${C.cyan}🗺️  旅行路线优化助手${C.reset}`);
  console.log(
    "输入要游览的地点，我会帮你规划不走回头路的最优路线（环线/单向）",
  );
  console.log(
    `输入 ${C.yellow}exit${C.reset} 或 ${C.yellow}quit${C.reset} 退出对话\n`,
  );

  while (true) {
    const input = await ask(`${C.bold}👤 你:${C.reset} `);
    const trimmed = input.trim();

    if (!trimmed) continue;

    if (["exit", "quit", "退出"].includes(trimmed.toLowerCase())) {
      rl.close();
      break;
    }

    process.stdout.write(`${C.bold}🤖 助手:${C.reset} `);

    try {
      for await (const evt of agent.stream(trimmed)) {
        renderEvent(evt);
      }
    } catch (err) {
      process.stdout.write(
        `\n${C.yellow}[错误] ${(err as Error).message}${C.reset}`,
      );
    }

    console.log(`\n`);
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

    case "structured_response": {
      const d = evt.data;
      console.log("evnet", evt);
      console.log("evt.data", evt.data);
      const arrow = d.routeType === "circular" ? "环线" : "单向";
      const route = d.locations.map((l) => l.name).join(" → ");
      console.log(
        `\n${C.green}${C.bold}📋 结构化路线数据 (${arrow})${C.reset}`,
      );
      console.log(`${C.green}${route}${C.reset}`);
      for (const s of d.segments) {
        console.log(
          `  ${C.dim}${s.from} → ${s.to}: ${s.distanceKm}km${C.reset}`,
        );
      }
      console.log(`${C.green}总距离: ${d.totalDistanceKm}km${C.reset}\n`);
      break;
    }
  }
}

main().catch((err) => {
  console.error("启动失败:", err);
  process.exit(1);
});
