/**
 * 创建一个 Agent
 * 1.内存中记录对话内容
 * 2.可以调用工具
 * 3.使用 ReAct 模式
 * 4.通过 RAG 知识库获取内容
 */

import { AgentExecutor, createReactAgent } from 'langchain/agents'
import { ChatDeepSeek } from '@langchain/deepseek'
import { 
  ChatPromptTemplate, 
  SystemMessagePromptTemplate, 
  HumanMessagePromptTemplate, 
  MessagesPlaceholder,
  PromptTemplate 
} from '@langchain/core/prompts'
import { DynamicStructuredTool } from '@langchain/core/tools'
import { TavilySearch } from '@langchain/tavily'
import { BufferMemory, ConversationSummaryBufferMemory } from 'langchain/memory'
import { ChatMessageHistory } from 'langchain/stores/message/in_memory'
import { BaseMessage, HumanMessage, AIMessage } from '@langchain/core/messages'
import { Document } from 'langchain/document'
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter'
import { MemoryVectorStore } from 'langchain/vectorstores/memory'
import { OpenAIEmbeddings } from '@langchain/openai'
import { createStuffDocumentsChain } from 'langchain/chains/combine_documents'
import { createRetrievalChain } from 'langchain/chains/retrieval'
import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

/**
 * 对话历史管理类
 * 负责管理和维护对话的历史记录
 */
class ConversationMemory {
  private chatHistory: ChatMessageHistory
  private memory: BufferMemory
  private maxTokenLimit: number

  constructor(maxTokenLimit: number = 2000) {
    this.chatHistory = new ChatMessageHistory()
    this.memory = new BufferMemory({
      chatHistory: this.chatHistory,
      returnMessages: true,
      memoryKey: 'chat_history'
    })
    this.maxTokenLimit = maxTokenLimit
  }

  /**
   * 添加用户消息到历史记录
   * @param {string} message - 用户消息
   */
  async addUserMessage(message: string): Promise<void> {
    await this.memory.chatHistory.addUserMessage(message)
  }

  /**
   * 添加AI消息到历史记录
   * @param {string} message - AI回复消息
   */
  async addAIMessage(message: string): Promise<void> {
    await this.memory.chatHistory.addAIChatMessage(message)
  }

  /**
   * 获取对话历史
   * @returns {Promise<BaseMessage[]>} 历史消息列表
   */
  async getHistory(): Promise<BaseMessage[]> {
    const messages = await this.chatHistory.getMessages()
    return messages
  }

  /**
   * 清空对话历史
   */
  async clearHistory(): Promise<void> {
    await this.chatHistory.clear()
  }

  /**
   * 获取格式化的历史记录用于提示
   * @returns {Promise<string>} 格式化的历史记录
   */
  async getFormattedHistory(): Promise<string> {
    const messages = await this.getHistory()
    return messages.map(msg => {
      const role = msg._getType() === 'human' ? 'Human' : 'Assistant'
      return `${role}: ${msg.content}`
    }).join('\n')
  }
}

/**
 * RAG 知识库管理类
 * 负责文档的加载、分割、向量化和检索
 */
class RAGKnowledgeBase {
  private vectorStore: MemoryVectorStore | null = null
  private embeddings: OpenAIEmbeddings
  private textSplitter: RecursiveCharacterTextSplitter

  constructor() {
    this.embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: 'text-embedding-3-small'
    })
    this.textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200
    })
  }

  /**
   * 从文本内容创建知识库
   * @param {string[]} texts - 文本内容数组
   * @returns {Promise<void>}
   */
  async createFromTexts(texts: string[]): Promise<void> {
    try {
      const documents = texts.map((text, index) => new Document({
        pageContent: text,
        metadata: { source: `document_${index}` }
      }))

      const splitDocs = await this.textSplitter.splitDocuments(documents)
      this.vectorStore = await MemoryVectorStore.fromDocuments(splitDocs, this.embeddings)
      console.log(`知识库创建成功，包含 ${splitDocs.length} 个文档片段`)
    } catch (error) {
      console.error('创建知识库失败:', error)
      throw error
    }
  }

  /**
   * 搜索相关文档
   * @param {string} query - 查询文本
   * @param {number} k - 返回结果数量
   * @returns {Promise<Document[]>} 相关文档列表
   */
  async searchDocuments(query: string, k: number = 3): Promise<Document[]> {
    if (!this.vectorStore) {
      throw new Error('知识库未初始化，请先调用 createFromTexts 方法')
    }

    try {
      const results = await this.vectorStore.similaritySearch(query, k)
      return results
    } catch (error) {
      console.error('文档搜索失败:', error)
      return []
    }
  }

  /**
   * 获取检索器
   * @param {number} k - 返回结果数量
   * @returns {any} 检索器实例
   */
  getRetriever(k: number = 3): any {
    if (!this.vectorStore) {
      throw new Error('知识库未初始化')
    }
    return this.vectorStore.asRetriever({ k })
  }
}

/**
 * 增强型 Agent 类
 * 集成内存管理、工具调用、ReAct 模式和 RAG 知识库
 */
class EnhancedReActAgent {
  private llm: ChatDeepSeek
  private memory: ConversationMemory
  private knowledgeBase: RAGKnowledgeBase
  private tools: any[]
  private agentExecutor: AgentExecutor | null = null

  constructor() {
    this.llm = this.createLLM()
    this.memory = new ConversationMemory()
    this.knowledgeBase = new RAGKnowledgeBase()
    this.tools = this.createTools()
  }

  /**
   * 创建并配置对话模型（LLM）
   * @returns {ChatDeepSeek} 已配置好的聊天模型实例
   */
  private createLLM(): ChatDeepSeek {
    return new ChatDeepSeek({
      model: 'deepseek-chat',
      apiKey: process.env.DEEPSEEK_API_KEY,
      streaming: false,
      maxTokens: 2048,
      temperature: 0.1,
      timeout: 15000,
    })
  }

  /**
   * 创建工具集合
   * @returns {any[]} 工具列表
   */
  private createTools(): any[] {
    // 网页搜索工具
    const webSearchTool = new DynamicStructuredTool({
      name: 'web_search',
      description: '使用网页搜索检索实时信息和最新资讯',
      schema: z.object({ 
        query: z.string().min(1, '查询不能为空').describe('搜索查询字符串') 
      }),
      func: async (input: { query: string }): Promise<string> => {
        try {
          const tavily = new TavilySearch({ maxResults: 5 })
          const res = await tavily.invoke({ query: input.query })
          return typeof res === 'string' ? res : JSON.stringify(res)
        } catch (e) {
          return `网页搜索失败: ${e instanceof Error ? e.message : String(e)}`
        }
      },
    })

    // RAG 知识库搜索工具
    const ragSearchTool = new DynamicStructuredTool({
      name: 'knowledge_search',
      description: '从本地知识库中搜索相关信息和文档',
      schema: z.object({ 
        query: z.string().min(1, '查询不能为空').describe('知识库搜索查询') 
      }),
      func: async (input: { query: string }): Promise<string> => {
        try {
          const docs = await this.knowledgeBase.searchDocuments(input.query, 3)
          if (docs.length === 0) {
            return '在知识库中未找到相关信息'
          }
          
          const results = docs.map((doc, index) => 
            `文档${index + 1}: ${doc.pageContent}`
          ).join('\n\n')
          
          return `知识库搜索结果:\n${results}`
        } catch (e) {
          return `知识库搜索失败: ${e instanceof Error ? e.message : String(e)}`
        }
      },
    })

    // 对话历史查询工具
    const historyTool = new DynamicStructuredTool({
      name: 'conversation_history',
      description: '查看当前对话的历史记录',
      schema: z.object({ 
        action: z.enum(['view', 'clear']).describe('操作类型：查看或清空历史') 
      }),
      func: async (input: { action: string }): Promise<string> => {
        try {
          if (input.action === 'clear') {
            await this.memory.clearHistory()
            return '对话历史已清空'
          } else {
            const history = await this.memory.getFormattedHistory()
            return history || '暂无对话历史'
          }
        } catch (e) {
          return `历史记录操作失败: ${e instanceof Error ? e.message : String(e)}`
        }
      },
    })

    return [webSearchTool, ragSearchTool, historyTool]
  }

  /**
   * 创建 ReAct 提示模板
   * @returns {PromptTemplate} ReAct 提示模板
   */
  private createReActPrompt(): PromptTemplate {
    const template = `你是一个智能助手，能够使用工具来回答问题。你需要按照以下格式进行推理：

可用工具:
{tools}

工具名称: {tool_names}

请使用以下格式回答问题：

Question: 用户的问题
Thought: 我需要思考如何回答这个问题
Action: 选择要使用的工具名称
Action Input: 工具的输入参数
Observation: 工具返回的结果
... (可以重复 Thought/Action/Action Input/Observation 多次)
Thought: 我现在知道最终答案了
Final Answer: 对用户问题的最终回答

对话历史:
{chat_history}

Question: {input}
Thought: {agent_scratchpad}`

    return PromptTemplate.fromTemplate(template)
  }

  /**
   * 初始化知识库
   * @param {string[]} documents - 文档内容数组
   */
  async initializeKnowledgeBase(documents: string[]): Promise<void> {
    try {
      await this.knowledgeBase.createFromTexts(documents)
      console.log('知识库初始化完成')
    } catch (error) {
      console.error('知识库初始化失败:', error)
      throw error
    }
  }

  /**
   * 初始化 Agent
   */
  async initializeAgent(): Promise<void> {
    try {
      const prompt = this.createReActPrompt()
      const agent = await createReactAgent({
        llm: this.llm,
        tools: this.tools,
        prompt
      })

      this.agentExecutor = new AgentExecutor({
        agent,
        tools: this.tools,
        maxIterations: 5,
        verbose: true,
        returnIntermediateSteps: true,
      })

      console.log('Agent 初始化完成')
    } catch (error) {
      console.error('Agent 初始化失败:', error)
      throw error
    }
  }

  /**
   * 处理用户问题
   * @param {string} question - 用户问题
   * @returns {Promise<string>} Agent 的回答
   */
  async ask(question: string): Promise<string> {
    if (!this.agentExecutor) {
      throw new Error('Agent 未初始化，请先调用 initializeAgent 方法')
    }

    try {
      // 添加用户消息到历史记录
      await this.memory.addUserMessage(question)

      // 获取对话历史
      const chatHistory = await this.memory.getFormattedHistory()

      // 调用 Agent
      const result = await this.agentExecutor.invoke({
        input: question,
        chat_history: chatHistory
      })

      const answer = result.output || '抱歉，我无法回答这个问题。'

      // 添加 AI 回复到历史记录
      await this.memory.addAIMessage(answer)

      return answer
    } catch (error) {
      const errorMsg = `处理问题时发生错误: ${error instanceof Error ? error.message : String(error)}`
      console.error(errorMsg)
      
      // 即使出错也要记录到历史中
      await this.memory.addAIMessage(errorMsg)
      
      return errorMsg
    }
  }

  /**
   * 获取对话历史
   * @returns {Promise<BaseMessage[]>} 历史消息列表
   */
  async getConversationHistory(): Promise<BaseMessage[]> {
    return await this.memory.getHistory()
  }

  /**
   * 清空对话历史
   */
  async clearHistory(): Promise<void> {
    await this.memory.clearHistory()
  }
}

/**
 * 验证必要的环境变量是否存在
 */
function validateEnv(): void {
  const missing: string[] = []
  if (!process.env.DEEPSEEK_API_KEY) missing.push('DEEPSEEK_API_KEY')
  if (!process.env.TAVILY_API_KEY) missing.push('TAVILY_API_KEY')
  if (!process.env.OPENAI_API_KEY) missing.push('OPENAI_API_KEY')
  
  if (missing.length > 0) {
    throw new Error(`缺少环境变量: ${missing.join(', ')}。请在 .env 中配置后重试。`)
  }
}

/**
 * 主函数：演示 Enhanced ReAct Agent 的使用
 */
async function main(): Promise<void> {
  try {
    console.log('🚀 启动增强型 ReAct Agent...')
    
    // 验证环境变量
    validateEnv()

    // 创建 Agent 实例
    const agent = new EnhancedReActAgent()

    // 初始化知识库（示例文档）
    const knowledgeDocuments = [
      `LangChain 是一个用于构建基于大语言模型应用的框架。它提供了多种组件，包括：
      1. LLMs 和 Chat Models - 语言模型接口
      2. Prompts - 提示模板管理
      3. Chains - 将多个组件链接在一起
      4. Agents - 能够使用工具的智能代理
      5. Memory - 对话历史管理
      6. Vector Stores - 向量数据库集成`,
      
      `ReAct (Reasoning and Acting) 是一种将推理和行动结合的提示技术。
      它让语言模型能够：
      1. 进行逐步推理 (Reasoning)
      2. 执行具体行动 (Acting)
      3. 观察行动结果 (Observation)
      4. 基于观察继续推理
      这种方法特别适合需要工具调用和多步推理的复杂任务。`,
      
      `向量数据库是专门用于存储和检索高维向量的数据库系统。
      在 RAG (Retrieval-Augmented Generation) 应用中，向量数据库用于：
      1. 存储文档的向量表示
      2. 执行相似性搜索
      3. 检索相关文档片段
      4. 支持语义搜索而非关键词匹配`
    ]

    await agent.initializeKnowledgeBase(knowledgeDocuments)

    // 初始化 Agent
    await agent.initializeAgent()

    console.log("开始对话")
    // 测试对话
    const questions = [
      '什么是 LangChain？',
      '请解释一下 ReAct 模式的工作原理',
      '搜索一下最新的人工智能发展趋势',
      '查看我们的对话历史'
    ]

    for (const question of questions) {
      console.log(`\n📝 问题: ${question}`)
      console.log('🤖 回答:')
      
      const answer = await agent.ask(question)
      console.log(answer)
      console.log('\n' + '='.repeat(80))
    }

    // 显示完整对话历史
    console.log('\n📚 完整对话历史:')
    const history = await agent.getConversationHistory()
    history.forEach((msg, index) => {
      const role = msg._getType() === 'human' ? '👤 用户' : '🤖 助手'
      console.log(`${index + 1}. ${role}: ${msg.content}`)
    })

  } catch (error) {
    console.error('❌ 运行 Enhanced ReAct Agent 时发生错误:', error)
  }
}

// 导出类和函数供其他模块使用
export { EnhancedReActAgent, ConversationMemory, RAGKnowledgeBase }

// 如果直接运行此文件，则执行主函数
  main()