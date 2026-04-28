import dotenv from 'dotenv'
import { BaseMessage } from "@langchain/core/messages";
import { ChatMessageHistory, BufferMemory } from "langchain/memory";
import { createReactAgent, AgentExecutor, createToolCallingAgent } from 'langchain/agents'
import { ChatDeepSeek } from "@langchain/deepseek";
import { PromptTemplate } from '@langchain/core/prompts'
import { DynamicStructuredTool } from 'langchain/tools'
import { TavilySearch } from '@langchain/tavily'
import { z } from 'zod'
import * as process from 'node:process'

dotenv.config()

console.log(process.env)

class ConversationMemory {
    static instanc: ConversationMemory
    private memory: BufferMemory
    private chatHistory: ChatMessageHistory

    constructor() {
        this.chatHistory = new ChatMessageHistory()

        this.memory = new BufferMemory({
            memoryKey: 'chat_history',
            chatHistory: this.chatHistory,
            returnMessages: true,
        }) 
    }

    async addAIMessage(message: string): Promise<void> {
        await this.memory.chatHistory.addAIChatMessage(message)
    }

    async addUserMessage(message: string): Promise<void> {
        await this.memory.chatHistory.addUserMessage(message)
    }

    async clearMessage(): Promise<void> {
       await this.memory.clear()
    }

    async getHistory(): Promise<BaseMessage[]> {
        const messages = await this.memory.chatHistory.getMessages()
        return messages
    }

    static getInstance(): ConversationMemory {
        if (!ConversationMemory.instanc) {
            ConversationMemory.instanc = new ConversationMemory()
        }
        return ConversationMemory.instanc
    }
}

class  ConversationReActAgent {
    private tools: any[] = []
    private memory: ConversationMemory
    private agentExecutor: AgentExecutor | null = null
    private llm: ChatDeepSeek
    constructor() {
        this.llm = this.createLLM()
        this.tools = this.createTools()
        this.memory = ConversationMemory.getInstance()
    }

    createLLM(): ChatDeepSeek {
        return new ChatDeepSeek({
            model: 'deepseek-chat',
            apiKey: process.env.DEEPSEEK_API_KEY,
            temperature: 0.1,
        })
    }
    
    createSystemPrompt(): PromptTemplate {
        const template = `You are a helpful assistant that can use tools to answer questions. You should think step by step and use the following format:

Available tools:
{tools}

Tool names: {tool_names}

Use the following format:

Question: the input question you must answer
Thought: you should always think about what to do
Action: the action to take, should be one of [{tool_names}]
Action Input: the input to the action
Observation: the result of the action
... (this Thought/Action/Action Input/Observation can repeat N times)
Thought: I now know the final answer
Final Answer: the final answer to the original input question

Chat History:
{chat_history}

Question: {input}
Thought: {agent_scratchpad}`
        return PromptTemplate.fromTemplate(template)
    }

    async initAgentExecutor(): Promise<void> {
        try {
            const prompt = this.createSystemPrompt()
            const agent = await createReactAgent({
                llm: this.llm,
                prompt: prompt,
                tools: this.tools,
            })
            this.agentExecutor = new AgentExecutor({ agent, tools: this.tools, maxIterations: 20, returnIntermediateSteps: true })
        } catch (error) {
            console.error('创建AgentExecutor失败:', error)
            throw error
        }
    }

    createTools(): DynamicStructuredTool[] {
        const tools: DynamicStructuredTool[] = []
        const tavily = new TavilySearch({ maxResults: 5, tavilyApiKey: process.env.TAVILY_API_KEY })


        const webSearchTool = new DynamicStructuredTool({
            name: 'web_search',
            description: '使用网页搜索检索实时信息和最新资讯',
            schema: z.string().min(1, '查询不能为空').describe('搜索查询字符串'),
            func: async (input: any): Promise<string> => {
                try {
                    const res = await tavily.invoke({ query: input })
                    return typeof res === 'string' ? res : JSON.stringify(res)
                } catch (e) {
                 return `网页搜索失败: ${e instanceof Error ? e.message : String(e)}`
                }
            },
        })
        tools.push(webSearchTool)

        return tools
    }

    async ask(question: string): Promise<void> {
        if (!this.agentExecutor) {
            await this.initAgentExecutor()
        }

        if(!question) {
            console.error('内容不能为空')
            return
        }

        console.log("question:\n", question)

        await this.memory.addUserMessage(question)

        const chat_history = await this.memory.getHistory()

        console.log("历史对话\n", chat_history)
        
        const result = await this.agentExecutor?.invoke({ input: question, chat_history })

        const answer = result?.output || '抱歉，我无法回答这个问题。'

        await this.memory.addAIMessage(answer)

        console.log("answer:\n", answer)
    }

    /**
     * 流式处理用户问题，实时返回 Agent 的思考过程和工具调用
     * @param question 用户问题
     * @returns 异步生成器，产生流式数据
     */
    async *stream(question: string): AsyncGenerator<any, void, unknown> {
        if (!this.agentExecutor) {
            await this.initAgentExecutor()
        }

        if (!question) {
            console.error('内容不能为空')
            return
        }

        console.log("question:\n", question)
        await this.memory.addUserMessage(question)
        const chat_history = await this.memory.getHistory()

        try {
            const stream = await this.agentExecutor?.stream({ input: question, chat_history })
            
            if (stream) {
                for await (const chunk of stream) {
                    console.log("Stream chunk:", JSON.stringify(chunk, null, 2))
                    
                    // 处理 Agent 的思考过程
                    if (chunk.agent && chunk.agent.messages) {
                        console.log("chunk", chunk)
                        for (const message of chunk.agent.messages) {
                            yield {
                                type: 'agent_thought',
                                content: message.content,
                                timestamp: new Date().toISOString()
                            }
                        }
                    }
                    
                    // 处理工具调用
                    if (chunk.tools && chunk.tools.messages) {
                        for (const message of chunk.tools.messages) {
                            yield {
                                type: 'tool_call',
                                tool_name: message.name || 'unknown',
                                content: message.content,
                                timestamp: new Date().toISOString()
                            }
                        }
                    }
                    
                    // 处理最终输出
                    if (chunk.output) {
                        await this.memory.addAIMessage(chunk.output)
                        yield {
                            type: 'final_answer',
                            content: chunk.output,
                            timestamp: new Date().toISOString()
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Stream error:', error)
            yield {
                type: 'error',
                content: `处理过程中出现错误: ${error}`,
                timestamp: new Date().toISOString()
            }
        }
    }

    /**
     * 简化的流式处理，只返回最终结果
     * @param question 用户问题
     * @returns 最终答案
     */
    async streamSimple(question: string): Promise<string> {
        if (!this.agentExecutor) {
            await this.initAgentExecutor()
        }

        if (!question) {
            console.error('内容不能为空')
            return '内容不能为空'
        }

        console.log("question:\n", question)
        await this.memory.addUserMessage(question)
        const chat_history = await this.memory.getHistory()

        try {
            const stream = await this.agentExecutor?.stream({ input: question, chat_history })
            let finalAnswer = ''
            
            if (stream) {
                for await (const chunk of stream) {
                    if (chunk?.output) {
                        finalAnswer = chunk?.output
                        await this.memory.addAIMessage(finalAnswer)
                        break
                    }
                }
            }
            
            console.log("answer:\n", finalAnswer ? finalAnswer : '抱歉，我无法回答这个问题。')
            return finalAnswer
        } catch (error) {
            console.error('StreamSimple error:', error)
            const errorMessage = `处理过程中出现错误: ${error}`
            await this.memory.addAIMessage(errorMessage)
            return errorMessage
        }
    }
}

async function main() {
    const agent = new ConversationReActAgent()

    const questionList= [
        '什么是二元一次方程？',
        '解二元一次方程的方式有那些',
        '2x+y=5 怎么解'    
    ]
    
    for (const question of questionList) {
        await agent.streamSimple(question)
    }
}

main()

// 导出类供其他模块使用
export { ConversationMemory, ConversationReActAgent }