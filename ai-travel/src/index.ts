import express from "express";
import { env } from "@/config/env.js";
import { createTravelGraph } from "@/graph/travel-graph.js";
import { createChatRouter } from "@/routes/chat.js";
import { createHealthRouter } from "@/routes/health.js";
import { closeDatabase } from "@/services/checkpoint.js";
import { getRedisClient } from "@/services/redis.js";

async function main() {
  const app = express();
  app.use(express.json());

  // Initialize graph
  console.log("Initializing travel agent (DeepAgents)...");
  const agent = await createTravelGraph();
  console.log("Agent initialized.");

  // Routes
  app.use("/health", createHealthRouter());
  app.use("/api/chat", createChatRouter(agent));

  // Start server
  const server = app.listen(env.PORT, () => {
    console.log(`AI Travel Agent running on http://localhost:${env.PORT}`);
    console.log(`  POST /api/chat         - invoke`);
    console.log(`  POST /api/chat/stream  - SSE stream`);
    console.log(`  GET  /health           - health check`);
  });

  // Graceful shutdown
  const shutdown = async () => {
    console.log("\nShutting down...");
    server.close();
    getRedisClient().disconnect();
    await closeDatabase();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
