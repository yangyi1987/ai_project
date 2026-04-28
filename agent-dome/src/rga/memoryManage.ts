import { ChatMessageHistory, BufferMemory } from "langchain/memory";
import { BaseMessage } from "@langchain/core/messages";

class MemoryManage {
  private static instance: MemoryManage;
  private memory: BufferMemory;
  private chatHistory: ChatMessageHistory;

  constructor(memoryKey: string) {
    this.chatHistory = new ChatMessageHistory();
    this.memory = new BufferMemory({
      memoryKey: memoryKey,
      chatHistory: this.chatHistory,
      returnMessages: true,
    });
  }

  async addAIMessage(message: string): Promise<void> {
    await this.memory.chatHistory.addAIChatMessage(message);
  }

  async addUserMessage(message: string): Promise<void> {
    await this.memory.chatHistory.addUserMessage(message);
  }

  async getHistory(): Promise<BaseMessage[]> {
    const messages = await this.memory.chatHistory.getMessages();
    return messages;
  }

  static getInstance(memoryKey: string): MemoryManage {
    if (!MemoryManage.instance) {
      MemoryManage.instance = new MemoryManage(
        memoryKey || `chat_history_${Date.now()}`,
      );
    }
    return MemoryManage.instance;
  }
}

export default MemoryManage;
