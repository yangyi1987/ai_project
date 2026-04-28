import { Router, type Request, type Response } from "express";
import { RagAgent } from "@agents/rag/index.js";

export const chatRouter = Router();

// Agent instances cache by sessionId
const agentCache = new Map<string, RagAgent>();

async function getAgent(sessionId?: string): Promise<{ agent: RagAgent; sessionId: string }> {
  if (sessionId && agentCache.has(sessionId)) {
    return { agent: agentCache.get(sessionId)!, sessionId };
  }
  const agent = await RagAgent.create({ sessionId });
  agentCache.set(agent.getSessionId(), agent);
  return { agent, sessionId: agent.getSessionId() };
}

interface ChatBody {
  message: string;
  sessionId?: string;
}

// POST /api/chat - standard request/response
chatRouter.post(
  "/",
  async (req: Request<object, object, ChatBody>, res: Response) => {
    const { message, sessionId } = req.body;

    if (!message) {
      res.status(400).json({ error: "message is required" });
      return;
    }

    try {
      const { agent, sessionId: sid } = await getAgent(sessionId);
      const { answer } = await agent.ask(message);

      res.json({ reply: answer, sessionId: sid });
    } catch (error) {
      console.error("[chat] error:", error);
      res.status(500).json({ error: "internal server error" });
    }
  },
);

interface StreamQuery {
  message?: string;
  sessionId?: string;
}

// GET /api/chat/stream - SSE streaming
chatRouter.get("/stream", async (req: Request<object, object, object, StreamQuery>, res: Response) => {
  const { message, sessionId } = req.query;

  if (!message) {
    res.status(400).json({ error: "message is required" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const abortController = new AbortController();
  req.on("close", () => {
    abortController.abort();
  });

  try {
    const { agent, sessionId: sid } = await getAgent(sessionId);

    res.write(`data: ${JSON.stringify({ sessionId: sid })}\n\n`);

    for await (const token of agent.askStream(message, abortController.signal)) {
      res.write(`data: ${JSON.stringify({ token })}\n\n`);
    }

    res.write("data: [DONE]\n\n");
  } catch (error) {
    console.error("[chat/stream] error:", error);
    res.write(`data: ${JSON.stringify({ error: "internal server error" })}\n\n`);
  }

  res.end();
});
