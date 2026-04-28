import { ChatOpenAI, tools } from "@langchain/openai";
import dotenv from "dotenv";
dotenv.config();

const client = new ChatOpenAI({
  temperature: 0.6,
  model: "glm-4.7",
  openai_api_key: "",
  openai_api_base: "https://open.bigmodel.cn/api/paas/v4/",
});
