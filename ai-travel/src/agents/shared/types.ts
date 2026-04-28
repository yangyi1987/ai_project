/** 地点坐标 */
export interface Location {
  name: string;
  lat: number;
  lng: number;
}

/** 路段信息 */
export interface RouteSegment {
  from: string;
  to: string;
  distanceKm: number;
}

/** 路线优化结果 */
export interface RouteData {
  routeType: "circular" | "one-way";
  locations: Location[];
  segments: RouteSegment[];
  totalDistanceKm: number;
}

/** Agent 事件类型 */
export type AgentEvent =
  | { type: "text"; content: string }
  | { type: "tool_start"; name: string; input: string }
  | { type: "tool_end"; name: string; output: string }
  | { type: "structured_response"; data: unknown };

/** Agent 错误 */
export interface AgentError {
  agent: string;
  message: string;
  recoverable: boolean;
}
