// Public API
export { createSummaryMiddleware } from "./middleware";
export type { SummaryMiddlewareConfig } from "./types";

// Types
export type {
  SummaryState,
  Decision,
  TriggerConfig,
  WindowConfig,
  EventLogEntry,
  ValidationResult,
  MessageGroup,
} from "./types";
export {
  SummaryStateSchema,
  DecisionSchema,
  DEFAULT_TRIGGER,
  DEFAULT_WINDOW,
} from "./types";

// Components（按需使用）
export { InMemorySummaryStore } from "./summary-store";
export { InMemoryEventLogger } from "./event-logger";
export { SummaryGenerator } from "./summary-generator";
export { validateSummaryUpdate } from "./summary-validator";

// Utilities
export {
  estimateTokens,
  estimateMessagesTokens,
  filterNonSummaryMessages,
} from "./token-estimator";
