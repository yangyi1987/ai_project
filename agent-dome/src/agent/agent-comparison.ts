/**
 * LangChain Agent 类型对比说明
 * createReactAgent vs createToolCallingAgent
 */

import { ChatDeepSeek } from "@langchain/deepseek";
import { createReactAgent, createToolCallingAgent } from 'langchain/agents'
import { PromptTemplate, ChatPromptTemplate } from '@langchain/core/prompts'

/**
 * 🔍 createReactAgent vs createToolCallingAgent 详细对比
 * 
 * ===== 1. 工作原理 =====
 * 
 * createReactAgent (ReAct Pattern):
 * - 基于 ReAct (Reasoning + Acting) 模式
 * - 使用文本格式的推理链：Thought → Action → Action Input → Observation
 * - LLM 需要按照特定的文本格式输出，然后由解析器解析
 * - 适用于所有支持文本生成的 LLM
 * 
 * createToolCallingAgent (Tool Calling):
 * - 基于原生工具调用功能
 * - 使用 LLM 的内置 function calling 能力
 * - LLM 直接输出结构化的工具调用请求
 * - 需要 LLM 原生支持 function calling（如 OpenAI GPT-4、Claude 等）
 * 
 * ===== 2. 输出格式对比 =====
 * 
 * ReAct Agent 输出示例：
 * ```
 * Thought: I need to search for weather information
 * Action: web_search
 * Action Input: {"query": "weather today"}
 * Observation: Today is sunny with 25°C
 * Thought: I now know the final answer
 * Final Answer: Today's weather is sunny with 25°C
 * ```
 * 
 * Tool Calling Agent 输出示例：
 * ```json
 * {
 *   "tool_calls": [
 *     {
 *       "name": "web_search",
 *       "args": {"query": "weather today"}
 *     }
 *   ]
 * }
 * ```
 * 
 * ===== 3. 兼容性对比 =====
 * 
 * | 特性           | createReactAgent      | createToolCallingAgent |
 * |----------------|----------------------|------------------------|
 * | LLM 要求       | 任何文本生成 LLM      | 需要原生 function calling 支持 |
 * | 解析复杂度     | 需要文本解析器        | 直接结构化输出          |
 * | 错误率         | 较高（格式解析错误）   | 较低（结构化输出）      |
 * | 性能           | 较慢（多轮解析）      | 较快（直接调用）        |
 * | 调试难度       | 较高（解析错误）      | 较低（结构化）          |
 * 
 * ===== 4. 使用场景 =====
 * 
 * 选择 createReactAgent 当：
 * - 使用不支持 function calling 的 LLM（如某些开源模型）
 * - 需要看到详细的推理过程
 * - 对解析错误有容错处理
 * - 使用 DeepSeek、Qwen 等国产模型
 * 
 * 选择 createToolCallingAgent 当：
 * - 使用支持 function calling 的 LLM（OpenAI、Claude、Gemini 等）
 * - 需要更高的准确性和性能
 * - 工具调用较为复杂
 * - 生产环境对稳定性要求高
 */

/**
 * ReAct Agent 提示模板示例
 */
const REACT_PROMPT_TEMPLATE = `
You are a helpful assistant that can use tools to answer questions.

Available tools:
{tools}

Tool names: {tool_names}

Use the following format:

Question: the input question you must answer
Thought: you should always think about what to do
Action: the action to take, should be one of [{tool_names}]
Action Input: the input to the action, MUST be valid JSON format for structured tools
Observation: the result of the action
... (this Thought/Action/Action Input/Observation can repeat N times)
Thought: I now know the final answer
Final Answer: the final answer to the original input question

For web_search tool, Action Input must be: {{"query": "your search query"}}

Question: {input}
{agent_scratchpad}`

/**
 * Tool Calling Agent 提示模板示例
 */
const TOOL_CALLING_PROMPT_TEMPLATE = `
You are a helpful assistant that can use tools to answer questions.

Available tools:
- web_search: Search the web for current information
- calculator: Perform mathematical calculations

When you need to use a tool, the system will automatically handle the tool calling format.
Just focus on providing helpful and accurate responses.`

/**
 * 创建 ReAct Agent 的示例代码
 */
async function createReActAgentExample(llm: ChatDeepSeek, tools: any[]): Promise<any> {
    const prompt = PromptTemplate.fromTemplate(REACT_PROMPT_TEMPLATE)
    
    const agent = await createReactAgent({
        llm: llm,
        prompt: prompt,
        tools: tools,
    })
    
    return agent
}

/**
 * 创建 Tool Calling Agent 的示例代码
 */
async function createToolCallingAgentExample(llm: ChatDeepSeek, tools: any[]): Promise<any> {
    const prompt = ChatPromptTemplate.fromMessages([
        ["system", TOOL_CALLING_PROMPT_TEMPLATE],
        ["human", "{input}"],
        ["placeholder", "{agent_scratchpad}"]
    ])
    
    const agent = await createToolCallingAgent({
        llm: llm,
        prompt: prompt,
        tools: tools,
    })
    
    return agent
}

/**
 * 常见错误和解决方案
 */
const COMMON_ISSUES = {
    reactAgent: {
        outputParsingFailure: {
            problem: "OUTPUT_PARSING_FAILURE - ReAct 解析器无法解析 LLM 输出",
            causes: [
                "LLM 输出格式不符合 ReAct 模式",
                "中文提示模板与英文解析器不匹配",
                "Action Input 格式不正确"
            ],
            solutions: [
                "使用标准英文 ReAct 提示模板",
                "明确指定 Action Input 必须是 JSON 格式",
                "为每个工具提供输入格式示例"
            ]
        },
        toolInputParsingException: {
            problem: "ToolInputParsingException - 工具输入格式错误",
            causes: [
                "Action Input 不是有效的 JSON",
                "JSON 结构与工具 schema 不匹配"
            ],
            solutions: [
                "在提示模板中明确指定每个工具的输入格式",
                "提供具体的 JSON 示例",
                "使用更严格的输入验证"
            ]
        }
    },
    toolCallingAgent: {
        functionCallingNotSupported: {
            problem: "LLM 不支持 function calling",
            causes: [
                "使用的 LLM 模型不支持原生工具调用",
                "API 配置错误"
            ],
            solutions: [
                "切换到支持 function calling 的 LLM",
                "使用 createReactAgent 作为替代方案"
            ]
        }
    }
}

export {
    createReActAgentExample,
    createToolCallingAgentExample,
    REACT_PROMPT_TEMPLATE,
    TOOL_CALLING_PROMPT_TEMPLATE,
    COMMON_ISSUES
}