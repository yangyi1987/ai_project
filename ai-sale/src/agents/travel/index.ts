import { ChatDeepSeek } from "@langchain/deepseek";
import dotenv from "dotenv";
import { createAgent } from "langchain";
import { MemorySaver, BaseCheckpointSaver } from "@langchain/langgraph";

dotenv.config();

const checkpointer: BaseCheckpointSaver = new MemorySaver();

const model = new ChatDeepSeek({
  apiKey: process.env.DEEPSEEK_API_KEY,
  model: "deepseek-chat",
  temperature: 0.7,
  timeout: 60000,
});

const agent = createAgent({
  model,
  checkpointer,
  tools: [],
  middleware: [],
});
