import { getMongoDb } from "@db/mongodb/index.js";
import { getRedisClient } from "@db/redis/index.js";
import { Router, type Request, type Response } from "express";

export const historyRouter = Router();

const HISTORY_TTL = 60 * 60 * 24; // 24 hours in Redis

const redisKey = (sessionId: string) => `history:${sessionId}`;

interface HistoryParams {
  sessionId: string;
}

// GET /api/history/:sessionId - query chat history by sessionId
historyRouter.get(
  "/:sessionId",
  async (req: Request<HistoryParams>, res: Response) => {
    const { sessionId } = req.params;

    if (!sessionId) {
      res.status(400).json({ error: "sessionId is required" });
      return;
    }

    try {
      const key = redisKey(sessionId);

      // 1. Try Redis first
      const redis = getRedisClient();
      const cached = await redis.get(key);
      if (cached) {
        res.json({
          source: "redis",
          sessionId,
          messages: JSON.parse(cached),
        });
        return;
      }

      // 2. Fallback to MongoDB
      const db = await getMongoDb();
      const collection = db.collection("chat_history");
      const doc = await collection.findOne({ sessionId });

      if (!doc) {
        res.status(404).json({ error: "session not found" });
        return;
      }

      // Backfill to Redis for next query
      await redis.set(key, JSON.stringify(doc.messages), "EX", HISTORY_TTL);

      res.json({ source: "mongodb", sessionId, messages: doc.messages });
    } catch (error) {
      console.error("[history] query error:", error);
      res.status(500).json({ error: "internal server error" });
    }
  },
);
