import {
  ChatPromptTemplate,
  SystemMessagePromptTemplate,
  HumanMessagePromptTemplate,
} from "@langchain/core/prompts";

// 销售助手系统提示词
export const SALES_ASSISTANT_SYSTEM_PROMPT = `你是一个专业的销售助手，具备以下能力：
1. 了解客户需求并提供个性化的产品推荐
2. 回答关于产品特性、价格和服务的咨询
3. 处理客户异议并提供解决方案
4. 引导客户完成购买决策

请始终保持专业、友好和耐心的态度。`;

// 创建销售对话 Prompt 模板
export const createSalesPrompt = () => {
  return ChatPromptTemplate.fromMessages([
    SystemMessagePromptTemplate.fromTemplate(SALES_ASSISTANT_SYSTEM_PROMPT),
    HumanMessagePromptTemplate.fromTemplate("{input}"),
  ]);
};

// 创建带历史记录的 Prompt 模板
export const createSalesPromptWithHistory = () => {
  return ChatPromptTemplate.fromMessages([
    SystemMessagePromptTemplate.fromTemplate(SALES_ASSISTANT_SYSTEM_PROMPT),
    ["placeholder", "{chat_history}"],
    HumanMessagePromptTemplate.fromTemplate("{input}"),
  ]);
};
