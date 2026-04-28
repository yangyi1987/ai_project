import { tool } from '@langchain/core/tools';
import { StateGraph, MessagesAnnotation, END, START } from '@langchain/langgraph';
import { ToolNode } from '@langchain/langgraph/prebuilt';
import { ChatDeepSeek } from '@langchain/deepseek';
import { TavilySearch } from '@langchain/tavily';
import dotenv from 'dotenv';
import { AIMessage, BaseMessage, HumanMessage, isAIMessageChunk, SystemMessage } from '@langchain/core/messages';
import { z } from 'zod';

dotenv.config();

// Tavily 搜索工具的输入校验 Schema
const TavilySearchSchema = z.object({
  query: z.string().min(1, '查询不能为空').describe('搜索查询字符串'),
  maxResults: z.number().int().positive().optional().describe('最大结果数'),
});

type TavilySearchInput = z.infer<typeof TavilySearchSchema>;

/**
 * Tavily 网页搜索工具函数
 * - 使用 TavilySearch 进行实时信息检索
 * - 输入校验使用 Zod，确保 query 非空
 * @param input 查询入参
 * @returns 字符串化的搜索结果
 */
const tavilySearchFn = tool(
  async (input: unknown): Promise<string> => {
    const { query, maxResults } = TavilySearchSchema.parse(input);
    const tavily = new TavilySearch({
      tavilyApiKey: process.env.TAVILY_API_KEY,
      maxResults: maxResults ?? 3,
    });
    const res = await tavily.invoke({ query });
    return typeof res === 'string' ? res : JSON.stringify(res);
  },
  {
    name: 'TavilySearch',
    description: '使用网页搜索检索实时信息和最新资讯',
    schema: TavilySearchSchema,
  }
);

const getWeather = tool((input: any) => {
  if (['sf', 'san francisco'].includes(input?.location.toLowerCase())) {
    return 'It\'s 60 degrees and foggy.';
  } else {
    return 'It\'s 90 degrees and sunny.';
  }
}, {
  name: 'get_weather',
  description: 'Call to get the current weather.',
  schema: z.object({
    location: z.string().describe("Location to get the weather for."),
  })
})

const getCoolestCities = tool(() => {
  return 'nyc, sf';
}, {
  name: 'get_coolest_cities',
  description: 'Get a list of coolest cities',
  schema: z.object({
    noOp: z.string().optional().describe("No-op parameter."),
  })
})

const tools = [tavilySearchFn, getWeather, getCoolestCities];
const toolNode = new ToolNode(tools);

// 创建并绑定工具的 LLM
const llm = new ChatDeepSeek({
  model: 'deepseek-chat',
  apiKey: process.env.DEEPSxEEK_API_KEY,
  temperature: 0,
});
const llmWithTools = llm.bindTools(tools);

/**
 * 调用模型节点
 * - 注入系统提示以鼓励使用 TavilySearch 工具
 * - 返回模型输出消息，用于路由到工具或结束
 */
async function callModel(state: typeof MessagesAnnotation.State) {
  const system = new SystemMessage(
    '你可以使用工具 TavilySearch 进行网页搜索和最新信息检索；当问题涉及实时信息、外部事实或需要查询时，请调用该工具。'
  );
  const response = await llmWithTools.invoke([system, ...state.messages]);
  return { messages: [response] };
}

/**
 * 路由判断函数
 * - 若模型包含 tool_calls，则进入工具节点
 * - 否则返回 __end__ 结束对话
 */
function shouldContinue({ messages }: typeof MessagesAnnotation.State) {
  const lastMessage = messages[messages.length - 1] as AIMessage;
  if (lastMessage.tool_calls?.length) {
    return 'tools';
  }
  return END;
}

// 构建工作流
const workflow = new StateGraph(MessagesAnnotation)
  .addNode('agent', callModel)
  .addEdge(START, 'agent')
  .addNode('tools', toolNode)
  .addEdge('tools', 'agent')
  .addConditionalEdges('agent', shouldContinue);

const app = workflow.compile();

// 演示调用
console.log('running');

const userMessage = new HumanMessage('帮我查询下2025年贵阳市在那个区购房最有性价比');


// for await (const event of await app.stream({
//   messages: [
//     userMessage,
//   ],
// }, { streamMode: 'updates' })) {
//   console.log('event', event);
// }

for await (const { event, data } of await app.streamEvents({
  messages: [
    userMessage,
  ],
}, {version: 'v1'})) {
  console.log('event', event);

    // if(isAIMessageChunk(data.chunk)) {
    //     console.log(data.chunk)
    //     // process.stdout.write(data.chunk.tool_call_chunks || '');
    // }
}

// const result = await app.invoke({
//   messages: [
//     userMessage,
//   ],
// });



// console.log("result", result)
// const messages = result.messages
// console.log("messages", messages)

// const aiMessages = messages.filter((message: BaseMessage) => message instanceof AIMessage)
// // console.log("aiMessages", aiMessages)

// if(Array.isArray(aiMessages) && aiMessages.length) {
//     aiMessages.forEach((message: AIMessage) => {
//         console.log('aiMessage', message.content);
//     })
// }




// const { messages: [, aiMessage] } = result;
// console.log('aiMessage', aiMessage.content);





