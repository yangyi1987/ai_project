import { describe, it, expect, vi, beforeAll } from "vitest";

// Mock dotenv
const mockDotenvConfig = vi.fn();
vi.mock("dotenv", () => ({
  default: { config: mockDotenvConfig },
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

// Mock createDeepAgent — capture params
const mockAgentInvoke = vi.fn().mockResolvedValue({
  messages: [{ content: "mock agent response" }],
});
const capturedAgentParams: Record<string, unknown> = {};

vi.mock("deepagents", () => ({
  createDeepAgent: vi.fn((params: Record<string, unknown>) => {
    Object.assign(capturedAgentParams, params);
    return { invoke: mockAgentInvoke };
  }),
}));

// Mock HumanMessage — capture content
const capturedMessageContents: string[] = [];

vi.mock("langchain", () => ({
  HumanMessage: vi.fn(({ content }: { content: string }) => {
    capturedMessageContents.push(content);
    return { content };
  }),
}));

// Import module under test once (triggers all side effects)
let chatDeepSeekModule: typeof import("@langchain/deepseek");
let deepagentsModule: typeof import("deepagents");
let dotenvModule: typeof import("dotenv");

beforeAll(async () => {
  chatDeepSeekModule = await import("@langchain/deepseek");
  deepagentsModule = await import("deepagents");
  dotenvModule = await import("dotenv");

  await import("../../src/agents/index.ts");
});

describe("src/agents/index.ts", () => {
  it("should call dotenv.config()", () => {
    expect(mockDotenvConfig).toHaveBeenCalled();
  });

  it("should create ChatDeepSeek with correct model config", () => {
    expect(chatDeepSeekModule.ChatDeepSeek).toHaveBeenCalled();
    expect(capturedModelConfig).toMatchObject({
      model: "deepseek-chat",
      temperature: 0.7,
      timeout: 12000,
      maxRetries: 6,
    });
    expect(capturedModelConfig.apiKey).toBe(process.env.DEEPSEEK_API_KEY);
  });

  it("should create deep agent with model instance and systemPrompt", () => {
    expect(deepagentsModule.createDeepAgent).toHaveBeenCalled();
    expect(capturedAgentParams.model).toBe(mockChatDeepSeekInstance);

    const prompt = capturedAgentParams.systemPrompt as string;
    expect(prompt).toContain("expert web search agent");
    expect(prompt).toContain("## Core Principles");
    expect(prompt).toContain("## Search Strategy");
    expect(prompt).toContain("## Response Format");
    expect(prompt).toContain("## Limitations");
  });

  it("should invoke agent with two HumanMessages", () => {
    expect(mockAgentInvoke).toHaveBeenCalledTimes(1);

    const invokeArgs = mockAgentInvoke.mock.calls[0][0];
    expect(invokeArgs).toHaveProperty("messages");
    expect(invokeArgs.messages).toHaveLength(2);
  });

  it("should pass correct message contents", () => {
    expect(capturedMessageContents).toContain("What is deepagents?");
    expect(capturedMessageContents).toContain(
      "What is the difference between deepAgents and langChain"
    );
  });
});
