import type { Send as SendType } from "@langchain/langgraph";
import { MemorySaver, StateGraph } from "@langchain/langgraph";
import { finalizeNode, mapNode, routeNode, supervisorNode } from "./nodes.js";
import { TravelPlanState } from "./state.js";

type State = typeof TravelPlanState.State;

/**
 * Supervisor 条件边路由
 *
 * 根据当前 state 决定下一步执行哪个 agent:
 *
 *   1. route 失败 (不可恢复) → finalize
 *   2. 尚未执行 route         → routeAgent
 *   3. route 完成后:
 *      - map + transport 都需要 → 并行 (Send fan-out)
 *      - 仅需 map               → mapAgent
 *      - 仅需 transport         → transportAgent
 *   4. 全部完成                → finalize
 */
function supervisorRouter(
  state: State,
): string | SendType | Array<string | SendType> {
  // route 不可恢复错误 → 直接结束
  const routeFailed = state.errors.find(
    (e) => e.agent === "route" && !e.recoverable,
  );
  if (routeFailed) return "finalize";

  // Step 1: 需要 route
  if (!state.route) return "routeAgent";

  // Step 2: route 完成后，决定 map / transport
  const hasShort = state.route.segments.some((s) => s.distanceKm < 100);

  // 已失败过的 agent 不再重试
  const mapFailed = state.errors.some((e) => e.agent === "map");
  const transportFailed = state.errors.some((e) => e.agent === "transport");

  const needMap = !state.mapOutput && !mapFailed;
  const needTransport = hasShort && !state.transportOutput && !transportFailed;

  // 并行: map + transport 同时执行
  // if (needMap && needTransport) {
  //   return [new Send("mapAgent", state), new Send("transportAgent", state)];
  // }

  if (needMap) return "mapAgent";
  // if (needTransport) return "transportAgent";

  // Step 3: 全部完成 (或可重试的都已失败) → finalize
  return "finalize";
}

/**
 * 构建 Supervisor StateGraph
 *
 * 拓扑:
 *
 *   __start__ → supervisor ──→ routeAgent → supervisor
 *                     │              ├── mapAgent       ──→ supervisor
 *                     │              └── transportAgent ─→ supervisor
 *                     └──→ finalize ──→ __end__
 *
 * 并行: supervisor 路由到 mapAgent + transportAgent 时使用 Send fan-out
 */
export function createSupervisorGraph() {
  const workflow = new StateGraph(TravelPlanState)
    .addNode("supervisor", supervisorNode)
    .addNode("routeAgent", routeNode)
    .addNode("mapAgent", mapNode)
    // .addNode("transportAgent", transportNode)
    .addNode("finalize", finalizeNode)
    .addEdge("__start__", "supervisor")
    .addConditionalEdges("supervisor", supervisorRouter)
    .addEdge("routeAgent", "supervisor")
    .addEdge("mapAgent", "supervisor")
    // .addEdge("transportAgent", "supervisor")
    .addEdge("finalize", "__end__");

  return workflow.compile({ checkpointer: new MemorySaver() });
}
