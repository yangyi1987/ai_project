import cors from "cors";
import express from "express";
import { chatRouter } from "./routes/chat.js";
import { historyRouter } from "./routes/history.js";

export function createServer() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Routes
  app.use("/api/chat", chatRouter);
  app.use("/api/history", historyRouter);

  // Health check
  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  return app;
}
