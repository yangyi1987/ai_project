import { Annotation, MessagesAnnotation } from "@langchain/langgraph";

/** Agent 错误 */
export interface AgentError {
  agent: string;
  message: string;
  recoverable: boolean;
}

/** 路线数据 */
export interface RouteData {
  routeType: "circular" | "one-way";
  locations: Array<{ name: string; lat: number; lng: number }>;
  segments: Array<{ from: string; to: string; distanceKm: number }>;
  totalDistanceKm: number;
}

/**
 * Supervisor 编排状态
 *
 * 所有 agent 共享此状态，通过 Annotation reducer 自动合并。
 * - route / mapOutput / transportOutput: last-value
 * - errors: accumulate (concat)
 * - messages: accumulate (LangGraph 内置)
 */
export const TravelPlanState = Annotation.Root({
  ...MessagesAnnotation.spec,

  // 用户输入
  userInput: Annotation<string>,

  // Route Agent 产出
  route: Annotation<RouteData>,

  // Map Agent 产出 (文本)
  mapOutput: Annotation<string>,

  // Transport Agent 产出 (文本)
  transportOutput: Annotation<string>,

  // 错误收集 (accumulate)
  errors: Annotation<AgentError[]>({
    reducer: (a, b) => a.concat(b),
    default: () => [],
  }),

  // Supervisor 路由决策
  nextStep: Annotation<string>,
});
