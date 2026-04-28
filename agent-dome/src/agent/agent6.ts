import { ChatDeepSeek } from "@langchain/deepseek";
import dotenv from "dotenv";
import {
  ChatPromptTemplate,
  HumanMessagePromptTemplate,
  SystemMessagePromptTemplate,
} from "@langchain/core/prompts";
// import { MCPromptTemplate } from '@langchain/core/prompts/mc_prompt'
import { z } from "zod";
import { createAMapTools } from "../tools/amap_tool.js";

dotenv.config();

// 房屋销售智能体

// 使用 deepseek 模型 定义个 agent，用于识别用户意图与位置提取
// agent1 用于分析房价
// agent2 用于分析地理位置、周边设施
// agent3 用于对比同小区不同房屋的价格

const llm = new ChatDeepSeek({
  model: "deepseek-chat",
  apiKey: process.env.DEEPSEEK_API_KEY,
  temperature: 0,
});

// 位置信息提取结构
const LocationSchema = z.object({
  address: z.string().optional().describe("完整地址（若可推断）"),
});

// 修改第20行：使用结构化输出以提取位置信息
const structuredLocationLLM = llm.withStructuredOutput(LocationSchema);
const { address } = await structuredLocationLLM.invoke(
  "帮我查询下贵阳市区中的白云区下面的光明小区房源",
);

// const amapTools = createAMapTools()
console.log(address);
// 定义一个 ReAct 的智能体，用于调用 amapTools 工具获取小区周边信息,并分析小区周边设施
