import { z } from "zod";

// ─── Summary Schema ───────────────────────────────────────────

export const DecisionSchema = z.object({
  content: z.string(),
  reason: z.string(),
  timestamp: z.string(),
});

export const SummaryStateSchema = z.object({
  user_goal: z.string().default(""),
  current_task: z.string().default(""),
  key_topics: z.array(z.string()).default([]),
  decisions: z.array(DecisionSchema).default([]),
  constraints: z.array(z.string()).default([]),
  open_questions: z.array(z.string()).default([]),
  summary_version: z.number().default(0),
  last_updated: z.string().default(""),
  message_range: z
    .object({
      first_msg_index: z.number(),
      last_msg_index: z.number(),
    })
    .optional(),
});

export type Decision = z.infer<typeof DecisionSchema>;
export type SummaryState = z.infer<typeof SummaryStateSchema>;

// ─── Trigger Config ───────────────────────────────────────────

export interface TriggerConfig {
  /** 消息条数阈值（默认 12） */
  maxMessages: number;
  /** Token 数阈值（默认 4000） */
  maxTokens: number;
  /** 两次汇总最小间隔消息数（默认 4） */
  cooldown: number;
}

export const DEFAULT_TRIGGER: TriggerConfig = {
  maxMessages: 12,
  maxTokens: 4000,
  cooldown: 4,
};

// ─── Window Config ────────────────────────────────────────────

export interface WindowConfig {
  /** 保留的完整轮次数（默认 3） */
  keepRounds: number;
  /** 窗口内最大 token 数（默认 2000） */
  maxTokens: number;
}

export const DEFAULT_WINDOW: WindowConfig = {
  keepRounds: 3,
  maxTokens: 2000,
};

// ─── Event Log ────────────────────────────────────────────────

export interface EventLogEntry {
  session_id: string;
  timestamp: string;
  type: "human" | "ai" | "tool_call" | "tool_result" | "system";
  content: string;
  metadata?: Record<string, unknown>;
  /** 原始消息序号，单调递增 */
  message_index: number;
}

// ─── Validation ───────────────────────────────────────────────

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

// ─── Message Grouping ─────────────────────────────────────────

export interface MessageGroup {
  /** 触发消息（HumanMessage） */
  triggerIndex: number;
  /** 该轮次覆盖的消息索引范围 [start, end] */
  startIndex: number;
  endIndex: number;
}

// ─── Middleware Config ────────────────────────────────────────

export interface SummaryMiddlewareConfig {
  /** LLM 实例，用于汇总生成 */
  llm: { invoke: (input: string) => Promise<{ content: string }> };
  /** 触发条件 */
  trigger?: Partial<TriggerConfig>;
  /** 窗口配置 */
  window?: Partial<WindowConfig>;
  /** 每多少次增量后全量重建（默认 5） */
  rebuildInterval?: number;
}
