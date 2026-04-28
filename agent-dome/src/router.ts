import { ChatDeepSeek } from "@langchain/deepseek";
import { ChatPromptTemplate, HumanMessagePromptTemplate } from '@langchain/core/prompts'
import { SystemMessage } from '@langchain/core/messages'
import { TavilySearch  } from '@langchain/tavily'
import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const web_search_tool = new TavilySearch({ maxResults: 5, tavilyApiKey: process.env.TAVILY_API_KEY })

const llm = new ChatDeepSeek({
  model: 'deepseek-chat',
  apiKey: process.env.DEEPSEEK_API_KEY,
  temperature: 0,
})

const outputSchema = z.object({
  description: z.enum(["vectorstore", "web_search"]).describe('Given a user question choose to route it to web search or a vectorstore.')
})  

const structured_llm_router = llm.withStructuredOutput(outputSchema)

const system = `You are an expert at routing a user question to a vectorstore or web search.
The vectorstore contains documents related to agents, prompt engineering, and adversarial attacks.
Use the vectorstore for questions on these topics. Otherwise, use web-search.
`
// const question = 'What are the types of agent memory?'
const question = '微积分'

const route_prompt = ChatPromptTemplate.fromMessages([
    new SystemMessage(system),
    HumanMessagePromptTemplate.fromTemplate('{question}')
])


const prompt =  await route_prompt.formatPromptValue({
    question: question
})

const result = await structured_llm_router.invoke(prompt)
const description: 'vectorstore' | 'web_search' = result.description
console.log("description", description)

// if(description === 'vectorstore') {
//     console.log(description)
// } else {
//     const search_result = await web_search_tool.invoke({query: question})
//     console.log('搜索结果', search_result)
// }