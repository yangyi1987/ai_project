import { ChatAnthropic } from '@langchain/anthropic';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { ConversationContext, AIResponse, CustomerServiceConfig } from '../types/customer-service';

/**
 * AI客服服务类
 */
export class CustomerService {
  private model: ChatAnthropic;
  private conversations: Map<string, ConversationContext> = new Map();
  private systemPrompt: string;

  constructor(config: CustomerServiceConfig) {
    this.systemPrompt = config.systemPrompt || this.getDefaultSystemPrompt();
    this.model = new ChatAnthropic({
      modelName: config.model,
      temperature: config.temperature || 0.7,
      maxTokens: config.maxTokens || 2000,
      anthropicApiKey: process.env.ANTHROPIC_API_KEY,
    });
  }

  /**
   * 处理用户消息
   */
  async handleMessage(userId: string, content: string): Promise<AIResponse> {
    const conversation = this.getOrCreateConversation(userId);
    const userMessage: CustomerMessage = {
      id: this.generateId(),
      userId,
      content,
      timestamp: new Date(),
      role: 'user',
    };

    conversation.messages.push(userMessage);

    const messages = this.buildMessages(conversation);
    const response = await this.model.invoke(messages);

    const aiResponse: AIResponse = {
      content: response.content as string,
    };

    conversation.messages.push({
      id: this.generateId(),
      userId,
      content: aiResponse.content,
      timestamp: new Date(),
      role: 'assistant',
    });

    return aiResponse;
  }

  /**
   * 获取对话历史
   */
  getConversationHistory(userId: string): CustomerMessage[] {
    const conversation = this.conversations.get(userId);
    return conversation?.messages || [];
  }

  /**
   * 清除对话历史
   */
  clearConversation(userId: string): void {
    this.conversations.delete(userId);
  }

  /**
   * 更新系统提示词
   */
  updateSystemPrompt(prompt: string): void {
    this.systemPrompt = prompt;
  }

  private getOrCreateConversation(userId: string): ConversationContext {
    let conversation = this.conversations.get(userId);
    if (!conversation) {
      conversation = {
        userId,
        sessionId: this.generateId(),
        messages: [],
      };
      this.conversations.set(userId, conversation);
    }
    return conversation;
  }

  private buildMessages(conversation: ConversationContext): Array<SystemMessage | HumanMessage> {
    const messages: Array<SystemMessage | HumanMessage> = [
      new SystemMessage(this.systemPrompt),
    ];

    conversation.messages.forEach(msg => {
      if (msg.role === 'user') {
        messages.push(new HumanMessage(msg.content));
      }
    });

    return messages;
  }

  private getDefaultSystemPrompt(): string {
    return `你是一个专业的AI客服助手。你的职责是：

1. 友好地回答用户的问题
2. 提供准确和有用的信息
3. 如果不确定答案，请诚实说明
4. 保持专业和礼貌的语气
5. 尽可能简明扼要地回答

请用中文回答用户的问题。`;
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
