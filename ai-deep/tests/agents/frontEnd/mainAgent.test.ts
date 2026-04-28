import { describe, it, expect, vi, beforeAll } from "vitest";

// ─── Mocks ──────────────────────────────────────────────────────────────────

const mockDotenvConfig = vi.fn();
vi.mock("dotenv", () => ({
  default: { config: mockDotenvConfig },
}));

const mockWebSearch = { name: "web_search", func: vi.fn() };
vi.mock("@/tools/web_search", () => ({
  default: mockWebSearch,
}));

const mockChatDeepSeekInstance = { invoke: vi.fn().mockResolvedValue("ok") };
const capturedModelConfig: Record<string, unknown> = {};

vi.mock("@langchain/deepseek", () => ({
  ChatDeepSeek: vi.fn((config: Record<string, unknown>) => {
    Object.assign(capturedModelConfig, config);
    return mockChatDeepSeekInstance;
  }),
}));

vi.mock("@langchain/langgraph", () => ({
  MemorySaver: vi.fn(() => ({ save: vi.fn(), load: vi.fn() })),
}));

// Capture createDeepAgent params so we can inspect subagents config
const mockAgentInvoke = vi.fn();
const capturedAgentParams: Record<string, unknown> = {};

vi.mock("deepagents", () => ({
  createDeepAgent: vi.fn((params: Record<string, unknown>) => {
    Object.assign(capturedAgentParams, params);
    return { invoke: mockAgentInvoke };
  }),
  FilesystemBackend: vi.fn(() => ({ read: vi.fn(), write: vi.fn() })),
}));

// ─── Import module under test ───────────────────────────────────────────────

let deepagentsModule: typeof import("deepagents");
let langgraphModule: typeof import("@langchain/langgraph");

beforeAll(async () => {
  deepagentsModule = await import("deepagents");
  langgraphModule = await import("@langchain/langgraph");
  await import("../../../src/agents/frontEnd/mainAgent.ts");
});

// ─── Tests ──────────────────────────────────────────────────────────────────

describe("Frontend MainAgent", () => {
  // ── 1. 构造配置 ──────────────────────────────────────────────────────────

  it("should call dotenv.config()", () => {
    expect(mockDotenvConfig).toHaveBeenCalled();
  });

  it("should instantiate ChatDeepSeek with deepseek-chat config", () => {
    expect(capturedModelConfig).toMatchObject({
      model: "deepseek-chat",
      temperature: 0.7,
      timeout: 12000,
      maxRetries: 6,
    });
  });

  it("should create MemorySaver checkpointer", () => {
    expect(langgraphModule.MemorySaver).toHaveBeenCalledTimes(1);
  });

  it("should call createDeepAgent with correct base params", () => {
    expect(deepagentsModule.createDeepAgent).toHaveBeenCalledTimes(1);
    expect(capturedAgentParams.model).toBe(mockChatDeepSeekInstance);
    expect(capturedAgentParams.tools).toEqual([mockWebSearch]);
  });

  // ── 2. System Prompt ─────────────────────────────────────────────────────

  it("should contain planner role and delegation instructions in systemPrompt", () => {
    const prompt = capturedAgentParams.systemPrompt as string;
    expect(prompt).toContain("前端架构师");
    expect(prompt).toContain("task()");
    expect(prompt).toContain("子 Agent 调度");
  });

  // ── 3. SubAgents 配置 ────────────────────────────────────────────────────

  it("should pass subagents array to createDeepAgent", () => {
    const subagents = capturedAgentParams.subagents as Record<string, unknown>[];
    expect(subagents).toBeDefined();
    expect(Array.isArray(subagents)).toBe(true);
    expect(subagents.length).toBe(7);
  });

  it("should include all 7 subagents with correct names", () => {
    const subagents = capturedAgentParams.subagents as Record<string, unknown>[];
    const names = subagents.map((s) => s.name);
    expect(names).toEqual([
      "ui",
      "state",
      "api",
      "performance",
      "architecture",
      "debug",
      "codeSynthesizer",
    ]);
  });

  it("each subagent should have required fields: name, description, systemPrompt", () => {
    const subagents = capturedAgentParams.subagents as Record<string, unknown>[];
    for (const agent of subagents) {
      expect(agent).toHaveProperty("name");
      expect(agent).toHaveProperty("description");
      expect(agent).toHaveProperty("systemPrompt");
      expect(typeof agent.name).toBe("string");
      expect(typeof agent.description).toBe("string");
      expect(typeof agent.systemPrompt).toBe("string");
      expect((agent.name as string).length).toBeGreaterThan(0);
      expect((agent.description as string).length).toBeGreaterThan(0);
      expect((agent.systemPrompt as string).length).toBeGreaterThan(0);
    }
  });

  // ── 4. 各 SubAgent 详情验证 ──────────────────────────────────────────────

  describe("ui subagent", () => {
    it("should have writeFileTool", () => {
      const subagents = capturedAgentParams.subagents as Record<string, unknown>[];
      const ui = subagents.find((s) => s.name === "ui")!;
      const tools = ui.tools as { name: string }[];
      expect(tools.some((t) => t.name === "write_file")).toBe(true);
    });

    it("should mention React + TypeScript + Tailwind in systemPrompt", () => {
      const subagents = capturedAgentParams.subagents as Record<string, unknown>[];
      const ui = subagents.find((s) => s.name === "ui")!;
      expect(ui.systemPrompt).toContain("React");
      expect(ui.systemPrompt).toContain("TypeScript");
      expect(ui.systemPrompt).toContain("Tailwind");
    });
  });

  describe("state subagent", () => {
    it("should have writeFileTool", () => {
      const subagents = capturedAgentParams.subagents as Record<string, unknown>[];
      const state = subagents.find((s) => s.name === "state")!;
      const tools = state.tools as { name: string }[];
      expect(tools.some((t) => t.name === "write_file")).toBe(true);
    });

    it("should mention Zustand and React Query in systemPrompt", () => {
      const subagents = capturedAgentParams.subagents as Record<string, unknown>[];
      const state = subagents.find((s) => s.name === "state")!;
      expect(state.systemPrompt).toContain("Zustand");
      expect(state.systemPrompt).toContain("React Query");
    });
  });

  describe("api subagent", () => {
    it("should have writeFileTool", () => {
      const subagents = capturedAgentParams.subagents as Record<string, unknown>[];
      const api = subagents.find((s) => s.name === "api")!;
      const tools = api.tools as { name: string }[];
      expect(tools.some((t) => t.name === "write_file")).toBe(true);
    });
  });

  describe("performance subagent", () => {
    it("should have no extra tools", () => {
      const subagents = capturedAgentParams.subagents as Record<string, unknown>[];
      const perf = subagents.find((s) => s.name === "performance")!;
      expect(perf.tools).toBeUndefined();
    });

    it("should focus on render / bundle / network", () => {
      const subagents = capturedAgentParams.subagents as Record<string, unknown>[];
      const perf = subagents.find((s) => s.name === "performance")!;
      expect(perf.systemPrompt).toContain("渲染优化");
      expect(perf.systemPrompt).toContain("包体积优化");
    });
  });

  describe("architecture subagent", () => {
    it("should have no extra tools", () => {
      const subagents = capturedAgentParams.subagents as Record<string, unknown>[];
      const arch = subagents.find((s) => s.name === "architecture")!;
      expect(arch.tools).toBeUndefined();
    });
  });

  describe("debug subagent", () => {
    it("should have no extra tools", () => {
      const subagents = capturedAgentParams.subagents as Record<string, unknown>[];
      const dbg = subagents.find((s) => s.name === "debug")!;
      expect(dbg.tools).toBeUndefined();
    });
  });

  describe("codeSynthesizer subagent", () => {
    it("should have readFileTool and writeFileTool", () => {
      const subagents = capturedAgentParams.subagents as Record<string, unknown>[];
      const synth = subagents.find((s) => s.name === "codeSynthesizer")!;
      const tools = synth.tools as { name: string }[];
      const toolNames = tools.map((t) => t.name);
      expect(toolNames).toContain("read_file");
      expect(toolNames).toContain("write_file");
    });
  });

  // ── 5. 文件系统后端和中断配置 ────────────────────────────────────────────

  it("should configure FilesystemBackend with virtualMode=true", () => {
    expect(deepagentsModule.FilesystemBackend).toHaveBeenCalledTimes(1);
    const fsConfig = (deepagentsModule.FilesystemBackend as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(fsConfig.virtualMode).toBe(true);
  });

  it("should configure interruptOn for file operations", () => {
    expect(capturedAgentParams.interruptOn).toEqual({
      read_file: true,
      write_file: true,
      delete_file: true,
    });
  });

  // ── 6. 导出验证 ─────────────────────────────────────────────────────────

  it("should export an agent with invoke method", async () => {
    const agentModule = await import("../../../src/agents/frontEnd/mainAgent.ts");
    const agent = agentModule.default;
    expect(agent).toBeDefined();
    expect(typeof agent.invoke).toBe("function");
  });
});
