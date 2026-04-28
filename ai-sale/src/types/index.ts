/**
 * 项目类型定义
 */

// 消息类型
export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// 对话上下文
export interface ConversationContext {
  sessionId: string;
  messages: Message[];
  metadata?: Record<string, unknown>;
}

// Agent 响应
export interface AgentResponse {
  content: string;
  toolCalls?: ToolCall[];
  metadata?: Record<string, unknown>;
}

// 工具调用
export interface ToolCall {
  name: string;
  args: Record<string, unknown>;
  result?: unknown;
}

// 销售场景类型
export interface CustomerInfo {
  name?: string;
  company?: string;
  industry?: string;
  budget?: number;
  requirements?: string[];
}

export interface ProductInfo {
  id: string;
  name: string;
  description: string;
  price: number;
  features: string[];
}
