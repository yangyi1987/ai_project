import { AgentExecutor, createToolCallingAgent } from 'langchain/agents'
import { ChatDeepSeek } from '@langchain/deepseek'
import { ChatPromptTemplate, SystemMessagePromptTemplate, HumanMessagePromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts'
import { DynamicTool, DynamicStructuredTool } from '@langchain/core/tools'
import { TavilySearch } from '@langchain/tavily'
import dotenv from 'dotenv'
import { z } from 'zod'
import { ConversationChain } from "langchain/chains";


dotenv.config()

/**
 * 验证必要的环境变量是否存在
 * @returns {void}
 */
function validateEnv(): void {
  const missing: string[] = []
  if (!process.env.DEEPSEEK_API_KEY) missing.push('DEEPSEEK_API_KEY')
  if (!process.env.TAVILY_API_KEY) missing.push('TAVILY_API_KEY')
  if (missing.length > 0) {
    throw new Error(`缺少环境变量: ${missing.join(', ')}。请在 .env 中配置后重试。`)
  }
}

/**
 * 创建并返回工具集合（例如：网页搜索）
 * 说明：提供结构化工具以适配函数调用代理（Tool Calling Agent），避免 schema 不匹配。
 * @returns {any[]} 工具列表
 */
function createTools(): any[] {
  const tavily = new TavilySearch({ maxResults: 5 })

  const webSearch = new DynamicStructuredTool({
    name: 'web_search',
    description: '使用网页搜索检索实时信息。输入对象包含 query 字段作为查询字符串',
    schema: z.object({ query: z.string().min(1, '查询不能为空') }),
    /**
     * 执行网页搜索
     * @param {{ query: string }} input - 查询对象
     * @returns {Promise<string>} 搜索结果文本或结构化结果的字符串化
     */
    func: async (input: { query: string }): Promise<string> => {
      try {
        const res = await tavily.invoke({ query: input.query })
        return typeof res === 'string' ? res : JSON.stringify(res)
      } catch (e) {
        return `搜索失败: ${e instanceof Error ? e.message : String(e)}`
      }
    },
  })

  return [webSearch]
}

/**
 * 创建并配置对话模型（LLM）
 * @returns {ChatDeepSeek} 已配置好的聊天模型实例
 */
function createLLM(): ChatDeepSeek {
  return new ChatDeepSeek({
    model: 'deepseek-chat',
    apiKey: process.env.DEEPSEEK_API_KEY,
    streaming: false,
    maxTokens: 2048,
    temperature: 0,
    timeout: 10000,
  })
}

/**
 * 创建问答助理的提示模板（Prompt）
 * 说明：为函数调用代理准备的提示模板，包含工具占位符和 agent_scratchpad（消息数组）。
 * @returns {ChatPromptTemplate} 问答助理的提示模板
 */
function createQAPrompt(): ChatPromptTemplate {
  const prompt = ChatPromptTemplate.fromMessages([
    SystemMessagePromptTemplate.fromTemplate([
      '你是一个智能助手，你会简洁、准确地回答用户提出的问题。若你不确定答案，请明确说明你不确定。',
      '',
      '尽量使用合适的工具来检索最新或不确定的信息；否则直接给出最终答案。'
    ].join('\n')),
    // new MessagesPlaceholder('chat_history'),
    HumanMessagePromptTemplate.fromTemplate('{input}'),
    new MessagesPlaceholder('agent_scratchpad'),
  ])
  return prompt
}

/**
 * 创建问答助理 AgentExecutor（用于执行代理）
 * @param {ChatDeepSeek} llm - 已创建的对话模型
 * @param {ChatPromptTemplate} prompt - 问答提示模板
 * @param {any[]} tools - 工具列表
 * @returns {Promise<AgentExecutor>} 可调用的代理执行器实例（支持 invoke）
 */
async function createQAAgent(llm: ChatDeepSeek, prompt: ChatPromptTemplate, tools: any[]): Promise<AgentExecutor> {
  const agent = await createToolCallingAgent({ llm, tools, prompt })
  const agentExecutor = new AgentExecutor({ agent, tools , maxIterations: 5 })
  return agentExecutor
}

/**
 * 提问并获取代理回答
 * @param {AgentExecutor} agentExecutor - 代理执行器实例
 * @param {string} input - 用户问题
 * @returns {Promise<any>} 代理的回答（包含文本与可能的结构化信息）
 */
async function askQuestion(agentExecutor: AgentExecutor, input: string): Promise<any> {
  try {
    const result = await agentExecutor.invoke({ input })
    return result
  } catch (err) {
    // 将错误包装并继续上抛，供上层统一捕获与处理
    throw new Error(`代理执行失败: ${err instanceof Error ? err.message : String(err)}`)
  }
}

/**
 * 主入口：组装并运行问答助理
 * @returns {Promise<void>} 无返回值
 */
async function main(): Promise<void> {
  try {
    validateEnv()
    const llm = createLLM()
    // const conversationChain = new ConversationChain({ llm });
    const tools = createTools()
    // const tools: any[] = [];
    const prompt = createQAPrompt()
    const agentExecutor = await createQAAgent(llm, prompt, tools)

    const question = '给我解释下 langchain 中 createStructuredChatAgent 是什么？作用是什么？怎么使用?'
    console.log('问题: \n', question)
    const response = await askQuestion(agentExecutor, question)
    console.log('问答助理输出：', response)
  } catch (error) {
    console.error('运行问答助理发生错误：', error)
  }
}

// 执行主入口
main()
