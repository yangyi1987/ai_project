import { ConversationSummaryBufferMemory } from 'langchain/memory'

import { ConversationChain } from 'langchain/chains'
import { Ollama } from '@langchain/ollama'
import { ChatPromptTemplate, HumanMessagePromptTemplate, SystemMessagePromptTemplate } from '@langchain/core/prompts'

const llm = new Ollama({
  model: 'gemma3:1b',
  temperature: 0.4,
})

const memory = new ConversationSummaryBufferMemory({
  memoryKey: 'chat_history',
  returnMessages: true,
  maxTokenLimit: 1024,
  llm: new Ollama({
    model: 'gemma3:1b',
    temperature: 0,
  })
})


const prompt = ChatPromptTemplate.fromMessages([
  SystemMessagePromptTemplate.fromTemplate(
    '以下是人类和AI之间的友好对话。AI健谈且会从其上下文中提供大量具体细节。如果AI不知道问题的答案，它会诚实地说不知道。使用中文回复'
  ),
  SystemMessagePromptTemplate.fromTemplate(
    '历史聊天对话:\n{chat_history}\n\n'
  ),
  HumanMessagePromptTemplate.fromTemplate('{input}'),
])

const chain = new ConversationChain({
  llm,
  memory: memory,
  prompt: prompt
})
console.log("lllllll")
const result = await chain.invoke({ input: 'langchain 是什么？',   })

console.log("历史聊天记录:", { memory: await memory.loadMemoryVariables({}) });

