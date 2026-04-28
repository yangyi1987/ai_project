import { ChatAnthropic } from "@langchain/anthropic";
import {
  HumanMessage,
  SystemMessage,
  AIMessage,
} from "@langchain/core/messages";
import { BaseChatMessageHistory } from "@langchain/core/chat_history";
import { InMemoryChatMessageHistory } from "@langchain/core/chat_history";
import {
  RunnablePassthrough,
  RunnableSequence,
} from "@langchain/core/runnables";

/**
 * RGA Agent 配置
 */
export interface RGAAgentConfig {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
}

/**
 * RGA 消息类型
 */
export interface RGAMessage {
  id: string;
  content: string;
  role: "user" | "assistant" | "system";
  timestamp: Date;
  metadata?: Record<string, any>;
}

/**
 * RGA Agent 服务类
 */
export class RGAAgent {
  private model: ChatAnthropic;
  private systemPrompt: string;
  private messageHistories: Map<string, BaseChatMessageHistory> = new Map();

  constructor(config: RGAAgentConfig = {}) {
    this.systemPrompt = config.systemPrompt || this.getDefaultSystemPrompt();
    this.model = new ChatAnthropic({
      modelName: config.model || "claude-3-5-sonnet-20241022",
      temperature: config.temperature || 0.7,
      maxTokens: config.maxTokens || 2000,
      anthropicApiKey: process.env.ANTHROPIC_API_KEY,
    });
  }

  /**
   * 处理用户消息
   */
  async processMessage(
    userId: string,
    content: string,
    metadata?: Record<string, any>,
  ): Promise<string> {
    const history = this.getOrCreateHistory(userId);

    const systemMessage = new SystemMessage(this.systemPrompt);
    const humanMessage = new HumanMessage(content);

    const response = await this.model.invoke([
      systemMessage,
      ...history.messages,
      humanMessage,
    ]);

    const responseContent = response.content as string;

    // 保存消息到历史
    await history.addMessage(humanMessage);
    await history.addMessage(new AIMessage(responseContent));

    return responseContent;
  }

  /**
   * 处理带工具的复杂任务
   */
  async processWithTools(
    userId: string,
    content: string,
    tools?: any[],
  ): Promise<{ content: string; toolCalls?: any[] }> {
    const history = this.getOrCreateHistory(userId);

    const systemMessage = new SystemMessage(this.systemPrompt);
    const humanMessage = new HumanMessage(content);

    // 如果有工具，使用带工具的模型调用
    if (tools && tools.length > 0) {
      const response = await this.model
        .bindTools(tools)
        .invoke([systemMessage, ...history.messages, humanMessage]);

      const responseContent = response.content as string;
      const toolCalls = response.tool_calls;

      await history.addMessage(humanMessage);
      await history.addMessage(new AIMessage(responseContent));

      return {
        content: responseContent,
        toolCalls,
      };
    }

    // 普通处理
    const response = await this.model.invoke([
      systemMessage,
      ...history.messages,
      humanMessage,
    ]);

    const responseContent = response.content as string;

    await history.addMessage(humanMessage);
    await history.addMessage(new AIMessage(responseContent));

    return { content: responseContent };
  }

  /**
   * 获取用户对话历史
   */
  async getHistory(userId: string): Promise<RGAMessage[]> {
    const history = this.messageHistories.get(userId);
    if (!history) {
      return [];
    }

    const messages = history.messages;
    return messages.map((msg, index) => ({
      id: `${userId}-${index}`,
      content: msg.content as string,
      role: msg.getType() as "user" | "assistant" | "system",
      timestamp: new Date(),
    }));
  }

  /**
   * 清除用户对话历史
   */
  async clearHistory(userId: string): Promise<void> {
    const history = this.messageHistories.get(userId);
    if (history) {
      await history.clear();
    }
  }

  /**
   * 更新系统提示词
   */
  updateSystemPrompt(prompt: string): void {
    this.systemPrompt = prompt;
  }

  /**
   * 创建链式处理流程
   */
  createChain<R>(
    inputProcessor?: (input: any) => any,
    outputProcessor?: (output: any) => R,
  ) {
    const steps: any[] = [];

    if (inputProcessor) {
      steps.push({
        func: inputProcessor,
        name: "input_processor",
      });
    }

    steps.push({
      func: async (input: any) => {
        const { userId, content } = input;
        return {
          userId,
          content: await this.processMessage(userId, content),
        };
      },
      name: "agent",
    });

    if (outputProcessor) {
      steps.push({
        func: outputProcessor,
        name: "output_processor",
      });
    }

    return RunnableSequence.from(steps.map((step) => step.func));
  }

  /**
   * 批量处理消息
   */
  async processBatch(
    messages: Array<{ userId: string; content: string }>,
  ): Promise<Array<string>> {
    const promises = messages.map((msg) =>
      this.processMessage(msg.userId, msg.content),
    );
    return Promise.all(promises);
  }

  private getOrCreateHistory(userId: string): BaseChatMessageHistory {
    let history = this.messageHistories.get(userId);
    if (!history) {
      history = new InMemoryChatMessageHistory();
      this.messageHistories.set(userId, history);
    }
    return history;
  }

  private getDefaultSystemPrompt(): string {
    return `你是一个专业的 RGA (Return Goods Authorization) 智能助手。

你的职责包括：
1. 处理产品退货申请
2. 解答退货政策和流程问题
3. 协助填写退货表格
4. 跟进退货状态
5. 处理退款相关事宜

请：
- 用清晰、专业的语言回复
- 主动询问必要信息
- 提供准确的政策信息
- 保持友好和耐心的态度
- 使用中文回复`;
  }
}
