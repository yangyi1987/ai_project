import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import { createServer } from "../src/server/index.js";

// Mock RagAgent before importing routes
vi.mock("../src/agents/rag/index.js", () => {
  const mockAsk = vi.fn().mockResolvedValue({
    answer: "mocked answer",
    context: "mocked context",
  });

  return {
    RagAgent: {
      create: vi.fn().mockResolvedValue({
        ask: mockAsk,
        getSessionId: vi.fn().mockReturnValue("test-session-123"),
      }),
    },
  };
});

describe("POST /api/chat", () => {
  const app = createServer();

  it("should return 400 when message is missing", async () => {
    const res = await request(app).post("/api/chat").send({});

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "message is required" });
  });

  it("should return 400 when message is empty string", async () => {
    const res = await request(app).post("/api/chat").send({ message: "" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "message is required" });
  });

  it("should return reply and sessionId on success", async () => {
    const res = await request(app)
      .post("/api/chat")
      .send({ message: "hello" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      reply: "mocked answer",
      sessionId: "test-session-123",
    });
  });

  it("should reuse session when sessionId is provided", async () => {
    const res = await request(app)
      .post("/api/chat")
      .send({ message: "follow up", sessionId: "test-session-123" });

    expect(res.status).toBe(200);
    expect(res.body.sessionId).toBe("test-session-123");
  });

  it("should return 500 when agent throws", async () => {
    const { RagAgent } = await import("../src/agents/rag/index.js");
    const agent = await RagAgent.create();
    vi.mocked(agent.ask).mockRejectedValueOnce(new Error("boom"));

    const res = await request(app)
      .post("/api/chat")
      .send({ message: "trigger error" });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "internal server error" });
  });
});
