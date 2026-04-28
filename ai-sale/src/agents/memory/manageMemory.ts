import { BufferMemory } from "langchain/memory";
import { InMemoryChatMessageHistory } from "@langchain/core/chat_history";
import { BaseMessage, ToolMessage } from "@langchain/core/messages";

/**
 * 对话内存管理类
 * 用于存储和管理对话历史消息
 */
export class ManageMemory {
  private memory: BufferMemory;
  private chatHistory: InMemoryChatMessageHistory;

  constructor(memoryKey: string = "chat_history") {
    this.chatHistory = new InMemoryChatMessageHistory();

    this.memory = new BufferMemory({
      memoryKey,
      chatHistory: this.chatHistory,
      returnMessages: true,
    });
  }

  /**
   * 添加 AI 消息
   */
  public async addAIMessage(message: string): Promise<void> {
    await this.chatHistory.addAIMessage(message);
  }

  /**
   * 添加用户消息
   */
  public async addUserMessage(message: string): Promise<void> {
    await this.chatHistory.addUserMessage(message);
  }

  /**
   * 添加工具消息
   */
  public async addToolMessage(message: ToolMessage): Promise<void> {
    await this.chatHistory.addMessage(message);
  }

  /**
   * 添加任意消息
   */
  public async addMessage(message: BaseMessage): Promise<void> {
    await this.chatHistory.addMessage(message);
  }

  /**
   * 获取历史消息列表
   */
  public async getHistory(): Promise<BaseMessage[]> {
    const messages = await this.memory.chatHistory.getMessages();
    return messages;
  }

  /**
   * 清除所有历史消息
   */
  public async clearHistory(): Promise<void> {
    await this.chatHistory.clear();
  }

  /**
   * 获取 BufferMemory 实例（用于 chain）
   */
  public getBufferMemory(): BufferMemory {
    return this.memory;
  }

  /**
   * 获取历史消息数量
   */
  public async getMessageCount(): Promise<number> {
    const messages = await this.getHistory();
    return messages.length;
  }
}

/**
 * 多会话内存管理器
 * 支持按 sessionId 管理多个独立的对话内存
 */
export class SessionMemoryManager {
  private static instance: SessionMemoryManager;
  private sessions: Map<string, ManageMemory> = new Map();

  private constructor() {}

  public static getInstance(): SessionMemoryManager {
    if (!SessionMemoryManager.instance) {
      SessionMemoryManager.instance = new SessionMemoryManager();
    }
    return SessionMemoryManager.instance;
  }

  /**
   * 获取或创建指定会话的内存
   */
  public getMemory(sessionId: string): ManageMemory {
    if (!this.sessions.has(sessionId)) {
      this.sessions.set(sessionId, new ManageMemory(sessionId));
    }
    return this.sessions.get(sessionId)!;
  }

  /**
   * 删除指定会话的内存
   */
  public removeMemory(sessionId: string): boolean {
    return this.sessions.delete(sessionId);
  }

  /**
   * 清除所有会话内存
   */
  public clearAll(): void {
    this.sessions.clear();
  }

  /**
   * 获取所有活跃会话 ID
   */
  public getActiveSessionIds(): string[] {
    return Array.from(this.sessions.keys());
  }
}
