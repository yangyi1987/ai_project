import { ChatDeepSeek } from "@langchain/deepseek";
import {
  HumanMessage,
  SystemMessage,
  isAIMessage,
} from "@langchain/core/messages";
import dotenv from "dotenv";

import { createAgent } from "langchain";
import { MemorySaver } from "@langchain/langgraph";

dotenv.config();

const checkpointer = new MemorySaver();

const agent = createAgent({
  llm: new ChatDeepSeek({
    model: "deepseek-chat",
    apiKey: process.env.DEEPSEEK_API_KEY,
  }),
  checkpointer,
  tools: [],
});
