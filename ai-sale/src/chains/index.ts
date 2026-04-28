import { ChatOpenAI } from '@langchain/openai';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { RunnableSequence } from '@langchain/core/runnables';
import { appConfig } from '../config/index.js';
import { createSalesPrompt } from '../prompts/index.js';
import { logger } from '../utils/index.js';

// 创建 LLM 实例
export const createLLM = () => {
  return new ChatOpenAI({
    apiKey: appConfig.openai.apiKey,
    configuration: appConfig.openai.baseUrl
      ? { baseURL: appConfig.openai.baseUrl }
      : undefined,
    model: appConfig.openai.modelName,
    temperature: appConfig.openai.temperature,
  });
};

// 创建基础对话链
export const createBasicChain = () => {
  const llm = createLLM();
  const prompt = createSalesPrompt();
  const outputParser = new StringOutputParser();

  return RunnableSequence.from([prompt, llm, outputParser]);
};

// 执行对话
export async function chat(input: string): Promise<string> {
  const chain = createBasicChain();

  logger.info('Processing chat request', { input });

  try {
    const response = await chain.invoke({ input });
    logger.debug('Chat response generated', { response });
    return response;
  } catch (error) {
    logger.error('Chat error', error);
    throw error;
  }
}
