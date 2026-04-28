import { tool } from '@langchain/core/tools';
import { createReactAgent, AgentExecutor, AgentExecutorInput} from "langchain/agents";
import { ChatDeepSeek } from "@langchain/deepseek";
import dotenv from "dotenv";
import { AIMessage, SystemMessage } from "@langchain/core/messages";
import { ChatPromptTemplate, SystemMessagePromptTemplate } from "@langchain/core/prompts";
import { Tool } from "langchain/tools";

dotenv.config();


async function main() {
  const model = new ChatDeepSeek({
    apiKey: process.env.DEEPSEEK_API_KEY,
    model: "deepseek-chat",
    temperature: 0,
  });

  const systemMessagePromptTemplate = SystemMessagePromptTemplate.fromTemplate("You are a helpful assistant. Be concise and accurate.")

  const prompt = ChatPromptTemplate.fromMessages([systemMessagePromptTemplate])

  const agent = await createReactAgent({ llm: model, prompt: prompt, tools: [] })

  const handleToolRuntimeErrors = (e: Error)=>{ return ''}

  const agentExecutor = new AgentExecutor({ agent: agent, tools: [], maxIterations: 20, handleToolRuntimeErrors })

  const result = await agentExecutor.invoke({ input: '你好', chat_history: [] })

  console.log("result", result)
}
main().catch(console.error)
