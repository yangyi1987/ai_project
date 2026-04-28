import dotenv from 'dotenv'
import { ChatDeepSeek } from "@langchain/deepseek";
import { PromptTemplate } from '@langchain/core/prompts'
import { DynamicStructuredTool } from 'langchain/tools'
import { z } from 'zod'

dotenv.config()

/**
 * 测试ReAct输出解析问题
 */
async function testReActParsing() {
    console.log("🔍 开始测试ReAct输出解析...")
    
    // 创建LLM
    const llm = new ChatDeepSeek({
        apiKey: process.env.DEEPSEEK_API_KEY,
        model: "deepseek-chat",
        temperature: 0.1,
        maxTokens: 1000,
    })
    
    // 创建简单的工具
    const calculatorTool = new DynamicStructuredTool({
        name: "calculator",
        description: "计算数学表达式",
        schema: z.object({
            expression: z.string().describe("要计算的数学表达式")
        }),
        func: async ({ expression }) => {
            try {
                // 简单的数学计算
                const result = eval(expression)
                return `计算结果: ${result}`
            } catch (error) {
                return `计算错误: ${error}`
            }
        }
    })
    
    // 创建ReAct提示模板
    const template = `You are a helpful assistant that can use tools to answer questions. You should think step by step and use the following format:

Available tools:
calculator: 计算数学表达式

Tool names: calculator

Use the following format:

Question: the input question you must answer
Thought: you should always think about what to do
Action: the action to take, should be one of [calculator]
Action Input: the input to the action (MUST be valid JSON format for structured tools)
Observation: the result of the action
... (this Thought/Action/Action Input/Observation can repeat N times)
Thought: I now know the final answer
Final Answer: the final answer to the original input question

Question: 2x+y=5 怎么解
Thought:`
    
    try {
        const prompt = PromptTemplate.fromTemplate(template)
        const formattedPrompt = await prompt.format({})
        
        console.log("📝 发送的提示:")
        console.log(formattedPrompt)
        console.log("\n" + "=".repeat(50) + "\n")
        
        const response = await llm.invoke(formattedPrompt)
        console.log("🤖 LLM响应:")
        console.log(response.content)
        
        // 检查响应格式是否符合ReAct模式
        const responseText = response.content as string
        
        console.log("\n" + "=".repeat(50))
        console.log("🔍 分析响应格式:")
        
        // 检查是否包含必要的ReAct元素
        const hasThought = /Thought:/i.test(responseText)
        const hasAction = /Action:/i.test(responseText)
        const hasActionInput = /Action Input:/i.test(responseText)
        const hasFinalAnswer = /Final Answer:/i.test(responseText)
        
        console.log(`- 包含 Thought: ${hasThought}`)
        console.log(`- 包含 Action: ${hasAction}`)
        console.log(`- 包含 Action Input: ${hasActionInput}`)
        console.log(`- 包含 Final Answer: ${hasFinalAnswer}`)
        
        // 尝试提取Action Input
        const actionInputMatch = responseText.match(/Action Input:\s*(.+?)(?=\n|$)/i)
        if (actionInputMatch) {
            const actionInput = actionInputMatch[1].trim()
            console.log(`- Action Input 内容: "${actionInput}"`)
            
            // 检查是否是有效的JSON
            try {
                JSON.parse(actionInput)
                console.log("✅ Action Input 是有效的JSON")
            } catch (e) {
                console.log("❌ Action Input 不是有效的JSON")
                console.log(`JSON解析错误: ${e}`)
            }
        }
        
    } catch (error) {
        console.error("❌ 测试失败:", error)
    }
}

testReActParsing().catch(console.error)