/**
 * 客户服务消息类型
 */
export interface CustomerMessage {
  id: string;
  userId: string;
  content: string;
  timestamp: Date;
  role: 'user' | 'assistant';
}

/**
 * 会话上下文
 */
export interface ConversationContext {
  userId: string;
  sessionId: string;
  messages: CustomerMessage[];
  metadata?: Record<string, any>;
}

/**
 * AI回复
 */
export interface AIResponse {
  content: string;
  confidence?: number;
  sources?: string[];
}

/**
 * 客户服务配置
 */
export interface CustomerServiceConfig {
  model: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
}
