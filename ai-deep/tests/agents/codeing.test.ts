import { describe, it, expect, vi, beforeAll } from "vitest";

// Mock dotenv
const mockDotenvConfig = vi.fn();
vi.mock("dotenv", () => ({
  default: { config: mockDotenvConfig },
}));

// Mock web_search tool
const mockWebSearch = { name: "web_search", func: vi.fn() };
vi.mock("@/tools/web_search", () => ({
  default: mockWebSearch,
}));

// Mock ChatDeepSeek — capture constructor config
const mockChatDeepSeekInstance = { invoke: vi.fn().mockResolvedValue("ok") };
const capturedModelConfig: Record<string, unknown> = {};

vi.mock("@langchain/deepseek", () => ({
  ChatDeepSeek: vi.fn((config: Record<string, unknown>) => {
    Object.assign(capturedModelConfig, config);
    return mockChatDeepSeekInstance;
  }),
}));

// Mock MemorySaver
vi.mock("@langchain/langgraph", () => ({
  MemorySaver: vi.fn(() => ({ save: vi.fn(), load: vi.fn() })),
}));

// Mock createDeepAgent & FilesystemBackend — capture params
const mockAgentInvoke = vi.fn().mockResolvedValue({
  messages: [{ role: "assistant", content: "CodingAgent mock response" }],
});
const capturedAgentParams: Record<string, unknown> = {};
const mockFilesystemBackendInstance = { read: vi.fn(), write: vi.fn() };

vi.mock("deepagents", () => ({
  createDeepAgent: vi.fn((params: Record<string, unknown>) => {
    Object.assign(capturedAgentParams, params);
    return { invoke: mockAgentInvoke };
  }),
  FilesystemBackend: vi.fn((_config: Record<string, unknown>) => {
    return mockFilesystemBackendInstance;
  }),
}));

// Captured instances per test
let chatDeepSeekModule: typeof import("@langchain/deepseek");
let deepagentsModule: typeof import("deepagents");
let langgraphModule: typeof import("@langchain/langgraph");

beforeAll(async () => {
  chatDeepSeekModule = await import("@langchain/deepseek");
  deepagentsModule = await import("deepagents");
  langgraphModule = await import("@langchain/langgraph");

  // Import module under test — triggers constructor side effects
  await import("../../src/agents/codeing/index.ts");
});

describe("CodingAgent class", () => {
  it("should call dotenv.config() on import", () => {
    expect(mockDotenvConfig).toHaveBeenCalled();
  });

  it("should instantiate ChatDeepSeek with correct config", () => {
    expect(chatDeepSeekModule.ChatDeepSeek).toHaveBeenCalledTimes(1);
    expect(capturedModelConfig).toMatchObject({
      model: "deepseek-chat",
      temperature: 0.7,
      timeout: 12000,
      maxRetries: 6,
    });
    expect(capturedModelConfig.apiKey).toBe(process.env.DEEPSEEK_API_KEY);
  });

  it("should create MemorySaver checkpointer", () => {
    expect(langgraphModule.MemorySaver).toHaveBeenCalledTimes(1);
  });

  it("should create FilesystemBackend with virtualMode=true", () => {
    expect(deepagentsModule.FilesystemBackend).toHaveBeenCalledTimes(1);
    const fsConfig = (deepagentsModule.FilesystemBackend as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(fsConfig.virtualMode).toBe(true);
  });

  it("should call createDeepAgent with correct parameters", () => {
    expect(deepagentsModule.createDeepAgent).toHaveBeenCalledTimes(1);
    expect(capturedAgentParams.model).toBe(mockChatDeepSeekInstance);
    expect(capturedAgentParams.tools).toEqual([mockWebSearch]);
    expect(capturedAgentParams.skills).toEqual(["/skills/"]);
  });

  it("should include React-specific system prompt", () => {
    const prompt = capturedAgentParams.systemPrompt as string;
    expect(prompt).toContain("React");
    expect(prompt).toContain("TypeScript");
    expect(prompt).toContain("核心能力");
    expect(prompt).toContain("工作原则");
    expect(prompt).toContain("编码习惯");
    expect(prompt).toContain("输出要求");
  });

  it("should configure interruptOn for file operations", () => {
    expect(capturedAgentParams.interruptOn).toEqual({
      read_file: true,
      write_file: true,
      delete_file: true,
    });
  });

  it("should export an agent with invoke method", async () => {
    const agentModule = await import("../../src/agents/codeing/index.ts");
    const agent = agentModule.default;
    expect(agent).toBeDefined();
    expect(typeof agent.invoke).toBe("function");
  });

  it("should return correct response when invoked", async () => {
    const agentModule = await import("../../src/agents/codeing/index.ts");
    const agent = agentModule.default;
    const result = await agent.invoke({
      messages: [{ role: "user", content: "Write a React hook" }],
    });
    expect(result).toBeDefined();
    expect(result.messages[0].content).toBe("CodingAgent mock response");
  });
});
