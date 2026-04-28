
import dotenv from 'dotenv';
import { ChatDeepSeek, ChatDeepSeekCallOptions } from '@langchain/deepseek'
import { HumanMessage,HumanMessageChunk,  SystemMessage, AIMessage, AIMessageChunk, } from '@langchain/core/messages';
import { ChatPromptTemplate, SystemMessagePromptTemplate, HumanMessagePromptTemplate, PromptTemplate } from '@langchain/core/prompts';
import { concat } from '@langchain/core/utils/stream';
import * as process from 'process';

dotenv.config()

const model = new ChatDeepSeek({
  model: 'deepseek-reasoner',
  apiKey: process.env.DEEPSEEK_API_KEY,
  streaming: true,
  // maxTokens: 2048,
  temperature: 0,
}) 
/**
 * 测试函数 - 使用流式处理方式调用模型
 * 流式处理可以逐步获取模型响应，提供更好的用户体验
 */
  console.log('开始流式调用...')

  const chatPromptTemplate = ChatPromptTemplate.fromMessages([
    SystemMessagePromptTemplate.fromTemplate('你是资深的数学领域专家、逻辑清晰、非常专业、熟悉数学领域中的各类知识'),
    HumanMessagePromptTemplate.fromTemplate('{input}')
  ])
  const prompt = await chatPromptTemplate.formatMessages({ input: '讲述下二元一次方式的常规解法、给一些教学案例' })

 const cache =  model.cache
 console.log('cache', cache)
  
  // const response = await model.stream(prompt)
  const response = await model.invoke(prompt)
  console.log("response", response)


  // let full: AIMessageChunk | undefined;
  // for await (const chunk of response) {
  //   // console.log(chunk)
  //   const contentStr = String( chunk?.content || "")
  //   process.stdout.write(contentStr)
  //   full = !full ? chunk : concat(full, chunk)
  // }
  // console.log("\n\n完整响应:", full?.content || '')

// test()



