import { RemoveMessage, SystemMessage } from "@langchain/core/messages";
import type { BaseMessage } from "@langchain/core/messages";
import { createMiddleware } from "langchain";

import type {
  SummaryMiddlewareConfig,
  TriggerConfig,
  WindowConfig,
  MessageGroup,
  SummaryState,
} from "./types";
import { DEFAULT_TRIGGER, DEFAULT_WINDOW } from "./types";
import { InMemorySummaryStore } from "./summary-store";
import { InMemoryEventLogger } from "./event-logger";
import { SummaryGenerator } from "./summary-generator";
import { validateSummaryUpdate } from "./summary-validator";
import {
  estimateTokens,
  estimateMessagesTokens,
  filterNonSummaryMessages,
} from "./token-estimator";
import { logger } from "@utils/logger";

// ─── 按轮次分组 ───────────────────────────────────────────────

function groupByRounds(messages: BaseMessage[]): MessageGroup[] {
  const groups: MessageGroup[] = [];
  let current: MessageGroup | null = null;

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const type = msg._getType?.() ?? msg.type;

    if (type === "human") {
      // 新轮次开始
      if (current) {
        current.endIndex = i - 1;
      }
      current = { triggerIndex: i, startIndex: i, endIndex: i };
      groups.push(current);
    }
    // system summary 消息不属于任何轮次
  }

  // 最后一组延伸到末尾
  if (current) {
    current.endIndex = messages.length - 1;
  }

  return groups;
}

// ─── 按轮次裁剪消息 ───────────────────────────────────────────

function pruneByRounds(
  messages: BaseMessage[],
  config: WindowConfig,
  summaryMsgId: string | undefined,
): RemoveMessage[] {
  const groups = groupByRounds(messages);
  if (groups.length <= config.keepRounds) return [];

  const toRemove: RemoveMessage[] = [];

  // 从后往前保留 keepRounds 个轮次
  let keptRounds = 0;
  let keptTokens = 0;
  let cutoffGroupIndex = groups.length;

  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    const roundTokens = estimateTokens(
      messages
        .slice(g.startIndex, g.endIndex + 1)
        .map((m) => String(m.content ?? ""))
        .join(""),
    );

    if (
      keptRounds >= config.keepRounds ||
      keptTokens + roundTokens > config.maxTokens
    ) {
      cutoffGroupIndex = i + 1;
      break;
    }

    keptRounds++;
    keptTokens += roundTokens;
    cutoffGroupIndex = i;
  }

  // 标记 cutoff 之前的所有消息为删除
  for (let i = 0; i < cutoffGroupIndex; i++) {
    const g = groups[i];
    for (let j = g.startIndex; j <= g.endIndex; j++) {
      const msg = messages[j];
      if (msg.id && msg.id !== summaryMsgId) {
        toRemove.push(new RemoveMessage({ id: msg.id }));
      }
    }
  }

  return toRemove;
}

// ─── 触发条件检查 ──────────────────────────────────────────────

function shouldTrigger(
  messages: BaseMessage[],
  config: TriggerConfig,
  lastTriggerCount: number,
): boolean {
  const nonSummaryMsgs = filterNonSummaryMessages(messages);
  const totalTokens = estimateMessagesTokens(nonSummaryMsgs);

  const msgTriggered = nonSummaryMsgs.length > config.maxMessages;
  const tokenTriggered = totalTokens > config.maxTokens;

  if (!msgTriggered && !tokenTriggered) {
    logger.debug(
      `[trigger] 未达阈值 — messages: ${nonSummaryMsgs.length}/${config.maxMessages}, tokens: ~${totalTokens}/${config.maxTokens}`,
    );
    return false;
  }

  // cooldown 检查：距上次触发至少间隔 cooldown 条消息（首次触发跳过 cooldown）
  if (lastTriggerCount > 0) {
    const messagesSinceLast = nonSummaryMsgs.length - lastTriggerCount;
    if (messagesSinceLast < config.cooldown) {
      logger.debug(
        `[trigger] cooldown 中 — ${messagesSinceLast}/${config.cooldown}`,
      );
      return false;
    }
  }

  logger.info(
    `[trigger] 触发汇总 — messages: ${nonSummaryMsgs.length}/${config.maxMessages}, tokens: ~${totalTokens}/${config.maxTokens}`,
  );
  return true;
}

// ─── 找到已有 summary 消息 ─────────────────────────────────────

function findSummaryMessage(
  messages: BaseMessage[],
): (BaseMessage & { content: string }) | undefined {
  return messages.find(
    (m): m is BaseMessage & { content: string } =>
      m._getType?.() === "system" &&
      typeof m.content === "string" &&
      m.content.includes("SUMMARY_JSON:"),
  );
}

// ─── 创建中间件 ────────────────────────────────────────────────

export function createSummaryMiddleware(config: SummaryMiddlewareConfig) {
  const triggerConfig: TriggerConfig = {
    ...DEFAULT_TRIGGER,
    ...config.trigger,
  };
  const windowConfig: WindowConfig = {
    ...DEFAULT_WINDOW,
    ...config.window,
  };
  const rebuildInterval = config.rebuildInterval ?? 5;

  const summaryStore = new InMemorySummaryStore();
  const eventLogger = new InMemoryEventLogger();
  const generator = new SummaryGenerator({ llm: config.llm });

  // 状态追踪
  let incrementalCount = 0;
  let lastTriggerMsgCount = 0;
  let consecutiveFailures = 0;

  return createMiddleware({
    name: "summary-middleware",

    async afterModel(state: { messages: BaseMessage[] }) {
      const { messages } = state;

      // 从 configurable 获取 sessionId（通过闭包外部传入或默认值）
      // 注意：LangGraph middleware 目前无法直接访问 configurable，
      // 因此使用 thread_id 映射策略：从 checkpoint state 中推断
      const sessionId = "default";

      // ── Step 1: 写入 Event Log ──
      const newMsgs = filterNonSummaryMessages(messages);
      await eventLogger.append(sessionId, newMsgs);

      // ── Step 2: 触发条件检查 ──
      if (!shouldTrigger(messages, triggerConfig, lastTriggerMsgCount)) {
        return {};
      }

      // ── Step 3: 获取已有 summary 和增量范围 ──
      const existingSummary = await summaryStore.get(sessionId);
      const lastSummaryIndex = existingSummary?.message_range?.last_msg_index ?? -1;

      const incrementalEvents = await eventLogger.getRange(
        sessionId,
        lastSummaryIndex + 1,
      );

      if (incrementalEvents.length === 0) {
        logger.debug("[summary] 无增量事件，跳过");
        return {};
      }

      // ── Step 4: 生成汇总（增量 or 全量重建）──
      let newSummary: SummaryState;

      // 连续失败 3 次后降级为全量重建
      const shouldRebuild =
        consecutiveFailures >= 3 || incrementalCount >= rebuildInterval;

      try {
        if (shouldRebuild) {
          const allEvents = await eventLogger.getAll(sessionId);
          newSummary = await generator.rebuild(allEvents);
          incrementalCount = 0;
          consecutiveFailures = 0;
        } else {
          newSummary = await generator.updateIncremental(
            existingSummary,
            incrementalEvents,
          );
          incrementalCount++;
        }
      } catch (e) {
        consecutiveFailures++;
        logger.error(
          `[summary] 生成失败 (${consecutiveFailures}次):`,
          e instanceof Error ? e.message : e,
        );
        return {};
      }

      // ── Step 5: 校验 ──
      if (existingSummary) {
        const validation = validateSummaryUpdate(existingSummary, newSummary);
        if (!validation.valid) {
          consecutiveFailures++;
          logger.warn(
            "[summary] 校验失败，保留旧 summary:",
            validation.errors,
          );
          return {};
        }
      }

      // 重置连续失败计数
      consecutiveFailures = 0;

      // ── Step 6: 存储新 summary ──
      await summaryStore.set(sessionId, newSummary);
      lastTriggerMsgCount = filterNonSummaryMessages(messages).length;

      // ── Step 7: 裁剪消息（按轮次） ──
      const existingSummaryMsg = findSummaryMessage(messages);
      const toRemove = pruneByRounds(
        messages,
        windowConfig,
        existingSummaryMsg?.id,
      );

      logger.info(
        `[summary] 完成: version=${newSummary.summary_version}, 删除 ${toRemove.length} 条消息, ${shouldRebuild ? "全量重建" : "增量更新"}`,
      );

      return {
        messages: [
          // 删除旧 summary message
          ...(existingSummaryMsg
            ? [new RemoveMessage({ id: existingSummaryMsg.id! })]
            : []),
          // 删除旧轮次
          ...toRemove,
          // 插入新 summary
          new SystemMessage({
            content: `SUMMARY_JSON:${JSON.stringify(newSummary)}`,
          }),
        ],
      };
    },
  });
}
