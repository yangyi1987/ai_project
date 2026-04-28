/**
 * Frontend MainAgent 集成测试
 *
 * 真实调用 DeepSeek API，观察 mainAgent 的完整运行过程：
 * 1. 打印 LLM 流式输出、工具调用、子 Agent 委派
 * 2. 验证是否调用了 subAgent
 * 3. 记录具体调用了哪些 subAgent
 *
 * 需要 DEEPSEEK_API_KEY 环境变量
 */

import dotenv from "dotenv";
import { resolve } from "path";
import { HumanMessage } from "@langchain/core/messages";
import { describe, it, expect } from "vitest";

// 加载项目根目录 .env
const envPath = resolve(process.cwd(), ".env");
const envResult = dotenv.config({ path: envPath });
console.log("[集成测试] .env 路径:", envPath);
console.log("[集成测试] .env 加载结果:", envResult.error ? envResult.error.message : "成功");
console.log(
  "[集成测试] DEEPSEEK_API_KEY:",
  process.env.DEEPSEEK_API_KEY ? "已加载 ✓" : "未找到 ✗",
);

// ─── 类型 ────────────────────────────────────────────────────────────────────

interface ProcessStep {
  type: "llm_start" | "llm_token" | "llm_end" | "tool_start" | "tool_end" | "other";
  name: string;
  detail: string;
  timestamp: number;
}

interface AgentRunResult {
  steps: ProcessStep[];
  subAgentCalls: Array<{
    name: string;
    description: string;
  }>;
  toolCalls: string[];
  finalMessages: unknown[];
}

// ─── 颜色辅助 ────────────────────────────────────────────────────────────────

const color = {
  reset: "\x1b[0m",
  cyan: "\x1b[36m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  magenta: "\x1b[35m",
  red: "\x1b[31m",
  dim: "\x1b[2m",
  bold: "\x1b[1m",
};

function c(colorCode: string, text: string): string {
  return `${colorCode}${text}${color.reset}`;
}

// ─── 核心追踪函数 ─────────────────────────────────────────────────────────────

async function runAgentWithTracking(
  agent: ReturnType<typeof import("@/agents/frontEnd/mainAgent").default>,
  prompt: string,
  threadId: string,
): Promise<AgentRunResult> {
  // 动态导入，避免模块副作用在 skip 时触发
  const { default: mainAgent } = await import(
    "@/agents/frontEnd/mainAgent"
  );

  const steps: ProcessStep[] = [];
  const subAgentCalls: AgentRunResult["subAgentCalls"] = [];
  const toolCalls: string[] = [];
  let finalMessages: unknown[] = [];

  console.log(
    `\n${c(color.bold, "════════════════════════════════════════════════════════")}`,
  );
  console.log(
    c(color.cyan, `  输入: "${prompt}"`),
  );
  console.log(
    c(color.dim, `  thread: ${threadId}`),
  );
  console.log(
    `${c(color.bold, "════════════════════════════════════════════════════════")}\n`,
  );

  const eventStream = mainAgent.streamEvents(
    { messages: [new HumanMessage(prompt)] },
    {
      configurable: { thread_id: threadId },
      version: "v2",
      recursionLimit: 50,
    },
  );

  let tokenBuffer = "";

  for await (const event of eventStream) {
    const { event: eventType, name, data } = event;

    // ── LLM 开始 ──────────────────────────────────────────────────────────
    if (eventType === "on_chat_model_start") {
      steps.push({
        type: "llm_start",
        name,
        detail: "LLM 推理开始",
        timestamp: Date.now(),
      });
      console.log(c(color.yellow, "\n[LLM] 🤔 开始推理..."));
    }

    // ── LLM 流式 token ────────────────────────────────────────────────────
    if (eventType === "on_chat_model_stream") {
      const chunk = data?.chunk;
      if (chunk?.content && typeof chunk.content === "string") {
        tokenBuffer += chunk.content;
        process.stdout.write(c(color.dim, chunk.content));
      }
      // 检测 tool_calls 中的信息
      if (chunk?.tool_calls) {
        for (const tc of chunk.tool_calls) {
          if (tc.name) {
            const token = c(
              color.magenta,
              `\n[LLM] 📞 决定调用工具: ${tc.name}`,
            );
            process.stdout.write(token);
          }
        }
      }
    }

    // ── LLM 结束 ──────────────────────────────────────────────────────────
    if (eventType === "on_chat_model_end") {
      if (tokenBuffer) {
        console.log(); // 换行
        tokenBuffer = "";
      }
      steps.push({
        type: "llm_end",
        name,
        detail: "LLM 推理完成",
        timestamp: Date.now(),
      });
      console.log(c(color.yellow, "[LLM] ✅ 推理完成"));
    }

    // ── 工具调用开始 ──────────────────────────────────────────────────────
    if (eventType === "on_tool_start") {
      toolCalls.push(name);
      const args = data?.input || {};

      // 特殊处理 task 工具（子 Agent 委派）
      if (name === "task") {
        const subAgentName =
          args.subagent_type || args.agent || args.name || "unknown";
        const taskDesc =
          args.description || args.task || args.input || "";
        subAgentCalls.push({
          name: subAgentName,
          description:
            typeof taskDesc === "string"
              ? taskDesc.substring(0, 120)
              : JSON.stringify(taskDesc).substring(0, 120),
        });
        steps.push({
          type: "tool_start",
          name,
          detail: `子Agent委派 → ${c(color.green, subAgentName)}: ${
            typeof taskDesc === "string"
              ? taskDesc.substring(0, 80)
              : JSON.stringify(taskDesc).substring(0, 80)
          }`,
          timestamp: Date.now(),
        });
        console.log(
          c(
            color.green,
            `\n[TOOL] 🚀 task() → 子Agent: ${subAgentName}`,
          ),
        );
        console.log(
          c(color.dim, `       描述: ${typeof taskDesc === "string" ? taskDesc.substring(0, 100) : JSON.stringify(taskDesc).substring(0, 100)}`),
        );
      } else {
        steps.push({
          type: "tool_start",
          name,
          detail: `工具调用: ${name}`,
          timestamp: Date.now(),
        });
        console.log(c(color.magenta, `\n[TOOL] 🔧 ${name}`));
        if (Object.keys(args).length > 0) {
          const preview = JSON.stringify(args).substring(0, 200);
          console.log(c(color.dim, `       参数: ${preview}`));
        }
      }
    }

    // ── 工具调用结束 ──────────────────────────────────────────────────────
    if (eventType === "on_tool_end") {
      steps.push({
        type: "tool_end",
        name,
        detail: `工具完成: ${name}`,
        timestamp: Date.now(),
      });
      const output = data?.output;
      const preview =
        typeof output === "string"
          ? output.substring(0, 150)
          : JSON.stringify(output ?? "").substring(0, 150);
      console.log(
        c(color.magenta, `[TOOL] ✅ ${name} 完成`),
      );
      console.log(c(color.dim, `       输出: ${preview}`));
    }
  }

  // 获取最终状态
  try {
    const finalState = await (
      agent || (await import("@/agents/frontEnd/mainAgent")).default
    ).invoke(
      { messages: [new HumanMessage(prompt)] },
      { configurable: { thread_id: `${threadId}-final` } },
    );
    finalMessages = finalState?.messages || [];
  } catch {
    // invoke 可能因为 interrupt 而失败，不影响测试
  }

  return { steps, subAgentCalls, toolCalls, finalMessages };
}

// ─── 测试 ────────────────────────────────────────────────────────────────────

const hasApiKey = !!process.env.DEEPSEEK_API_KEY;

describe.skipIf(!hasApiKey)("Frontend MainAgent 集成测试", () => {
  it(
    "应正确委派 UI 任务给 ui 子Agent",
    async () => {
      const { default: mainAgent } = await import(
        "@/agents/frontEnd/mainAgent"
      );
      const result = await runAgentWithTracking(
        mainAgent,
        "帮我创建一个登录表单组件，要求使用 React + TypeScript + Tailwind CSS，包含邮箱和密码输入框以及提交按钮",
        "integration-test-ui-001",
      );

      // ── 打印摘要报告 ────────────────────────────────────────────────────
      printReport(result);

      // ── 断言 ─────────────────────────────────────────────────────────────
      // 应该有工具调用（至少 task()）
      expect(result.toolCalls.length).toBeGreaterThan(0);
      console.log(
        c(color.cyan, `\n✅ 共调用了 ${result.toolCalls.length} 次工具`),
      );

      // 应该调用了 subAgent
      expect(result.subAgentCalls.length).toBeGreaterThan(0);
      console.log(
        c(color.cyan, `✅ 共调用了 ${result.subAgentCalls.length} 个子Agent`),
      );

      // 应该包含 ui 子Agent
      const subAgentNames = result.subAgentCalls.map((s) => s.name);
      expect(subAgentNames).toContain("ui");
      console.log(
        c(color.green, `✅ 确认调用了 ui 子Agent`),
      );
    },
    300_000,
  );

  it(
    "应正确委派状态管理任务给 state 子Agent",
    async () => {
      const { default: mainAgent } = await import(
        "@/agents/frontEnd/mainAgent"
      );
      const result = await runAgentWithTracking(
        mainAgent,
        "帮我设计一个购物车的状态管理方案，使用 Zustand + React Query，需要管理商品列表、购物车项和用户信息",
        "integration-test-state-001",
      );

      printReport(result);

      expect(result.toolCalls.length).toBeGreaterThan(0);
      expect(result.subAgentCalls.length).toBeGreaterThan(0);

      const subAgentNames = result.subAgentCalls.map((s) => s.name);
      expect(subAgentNames).toContain("state");
      console.log(c(color.green, `✅ 确认调用了 state 子Agent`));
    },
    300_000,
  );

  it(
    "复杂任务应调用多个子Agent",
    async () => {
      const { default: mainAgent } = await import(
        "@/agents/frontEnd/mainAgent"
      );
      const result = await runAgentWithTracking(
        mainAgent,
        "我需要搭建一个完整的前端用户管理模块，包括：用户列表页面（含表格和搜索）、用户详情弹窗、API 接口层设计、以及整体项目架构规划",
        "integration-test-multi-001",
      );

      printReport(result);

      expect(result.toolCalls.length).toBeGreaterThan(0);
      expect(result.subAgentCalls.length).toBeGreaterThanOrEqual(2);

      const subAgentNames = result.subAgentCalls.map((s) => s.name);
      console.log(
        c(color.cyan, `\n所有调用的子Agent: ${subAgentNames.join(", ")}`),
      );
      console.log(
        c(
          color.green,
          `✅ 确认调用了 ${subAgentNames.length} 个子Agent（含重复）`,
        ),
      );
    },
    300_000,
  );
});

// ─── 报告打印 ────────────────────────────────────────────────────────────────

function printReport(result: AgentRunResult): void {
  console.log(
    `\n${c(color.bold, "════════════════════ 运行报告 ════════════════════")}`,
  );

  // 步骤时间线
  console.log(c(color.bold, "\n📋 执行步骤:"));
  for (const [i, step] of result.steps.entries()) {
    const icon =
      step.type === "llm_start" || step.type === "llm_end"
        ? "🤖"
        : step.type === "tool_start" || step.type === "tool_end"
          ? "🔧"
          : "•";
    console.log(
      c(
        color.dim,
        `  ${String(i + 1).padStart(3)}. ${icon} ${step.detail}`,
      ),
    );
  }

  // 工具调用汇总
  console.log(c(color.bold, "\n🛠  工具调用统计:"));
  const toolCounts = new Map<string, number>();
  for (const t of result.toolCalls) {
    toolCounts.set(t, (toolCounts.get(t) || 0) + 1);
  }
  for (const [tool, count] of toolCounts) {
    console.log(c(color.magenta, `  - ${tool}: ${count} 次`));
  }

  // 子 Agent 调用详情
  console.log(c(color.bold, "\n🚀 子Agent 调用详情:"));
  if (result.subAgentCalls.length === 0) {
    console.log(c(color.red, "  ⚠ 未检测到子Agent调用"));
  } else {
    for (const [i, call] of result.subAgentCalls.entries()) {
      console.log(
        c(
          color.green,
          `  ${i + 1}. ${c(color.bold, call.name)} → ${call.description}`,
        ),
      );
    }
  }

  console.log(
    `${c(color.bold, "════════════════════════════════════════════════════")}\n`,
  );
}
