import { Router, type Request, type Response } from "express";
import type { TravelAgent } from "@/agents/travel-agent.js";
import { getCached, setCache, makeCacheKey } from "@/services/cache.js";

export function createChatRouter(agent: TravelAgent): Router {
  const router = Router();

  // Invoke - full response
  router.post("/", async (req: Request, res: Response) => {
    const { message, threadId } = req.body;

    if (!message) {
      res.status(400).json({ error: "message is required" });
      return;
    }

    const thread = threadId || "default";

    try {
      // Check cache
      const cacheKey = makeCacheKey(`${thread}:${message}`);
      const cached = await getCached(cacheKey);
      if (cached) {
        res.json({ response: cached, threadId: thread, cached: true });
        return;
      }

      const result = await agent.invoke(
        { messages: [{ role: "user", content: message }] },
        { configurable: { thread_id: thread } }
      );

      const lastMessage = result.messages[result.messages.length - 1];
      const response =
        typeof lastMessage.content === "string"
          ? lastMessage.content
          : JSON.stringify(lastMessage.content);

      // Cache the response
      await setCache(cacheKey, response);

      res.json({ response, threadId: thread });
    } catch (error) {
      console.error("Invoke error:", error);
      res.status(500).json({ error: "Failed to process request" });
    }
  });

  // Stream - SSE token-by-token
  router.post("/stream", async (req: Request, res: Response) => {
    const { message, threadId } = req.body;

    if (!message) {
      res.status(400).json({ error: "message is required" });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    try {
      const stream = await agent.stream(
        { messages: [{ role: "user", content: message }] },
        {
          configurable: { thread_id: threadId || "default" },
          streamMode: "messages",
        }
      );

      for await (const [chunk, metadata] of stream) {
        if (chunk.content) {
          res.write(
            `data: ${JSON.stringify({
              token: chunk.content,
              node: metadata.langgraph_node,
            })}\n\n`
          );
        }
      }

      res.write("data: [DONE]\n\n");
      res.end();
    } catch (error) {
      console.error("Stream error:", error);
      res.write(`data: ${JSON.stringify({ error: "Stream failed" })}\n\n`);
      res.end();
    }
  });

  return router;
}
