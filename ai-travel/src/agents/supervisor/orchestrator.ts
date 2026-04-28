import { TravelRouteAgent } from "@/agents/travel-route-agent/index.js";
import type { RouteResponse } from "@/agents/travel-route-agent/index.js";
import { TravelMapAgent } from "@/agents/travel-map-agent/index.js";
import { TravelTransportationAgent } from "@/agents/travel-transportation-agent/index.js";
import type { AgentEvent, AgentError, RouteData } from "@/agents/shared/types.js";
import { collectTextFromStream } from "@/agents/shared/stream.js";

// --- 编排状态 (orchestrator 专用) ---

export interface OrchestratorState {
  userInput: string;
  origin: string;
  destinations: string[];
  route?: RouteData;
  mapOutput?: string;
  transportOutput?: string;
  errors: AgentError[];
  steps: string[];
  currentStep: number;
}

// --- 统一流事件 ---

export type OrchestrationEvent =
  | { type: "step_start"; step: string }
  | { type: "agent_event"; step: string; event: AgentEvent }
  | { type: "step_end"; step: string; output?: string }
  | { type: "step_error"; step: string; error: AgentError }
  | { type: "parallel_start"; steps: string[] }
  | { type: "orchestration_end"; summary: OrchestratorState };

/** 单步执行结果 */
interface StepResult {
  step: string;
  output?: string;
  error?: AgentError;
}

// --- Orchestrator ---

export class TravelOrchestrator {
  private routeAgent: TravelRouteAgent;
  private mapAgent: TravelMapAgent;
  private transportAgent: TravelTransportationAgent;

  constructor(threadId = "default") {
    this.routeAgent = new TravelRouteAgent(threadId);
    this.mapAgent = new TravelMapAgent(threadId);
    this.transportAgent = new TravelTransportationAgent(threadId);
  }

  /**
   * 执行完整的旅行规划编排
   *
   * 流程:
   *   1. Route (invoke) → 获取结构化路线数据
   *   2. Map + Transport (并行收集结果)
   *   3. 依次流式输出 map / transport 结果
   *
   * 支持并行执行 + 错误隔离:
   *   - map 和 transport 同时执行，互不影响
   *   - 任一步骤失败不影响其他步骤
   *   - 所有错误收集到 state.errors 中
   */
  async *orchestrate(userInput: string): AsyncGenerator<OrchestrationEvent> {
    const state: OrchestratorState = {
      userInput,
      origin: "",
      destinations: [],
      errors: [],
      steps: ["route", "map", "transport"],
      currentStep: 0,
    };

    // === Step 1: Route (invoke — 获取结构化路线数据) ===
    yield { type: "step_start", step: "route" };
    try {
      const routeResult = await this.routeAgent.invoke(userInput);
      state.route = {
        routeType: routeResult.routeType,
        locations: routeResult.locations,
        segments: routeResult.segments,
        totalDistanceKm: routeResult.totalDistanceKm,
      };
      yield { type: "step_end", step: "route" };
    } catch (error: any) {
      const agentError: AgentError = {
        agent: "route",
        message: error.message ?? String(error),
        recoverable: false,
      };
      state.errors.push(agentError);
      yield { type: "step_error", step: "route", error: agentError };
      yield { type: "orchestration_end", summary: state };
      return;
    }

    // === Step 2: Map + Transport 并行收集 ===
    const shortSegments = state.route!.segments.filter(
      (seg) => seg.distanceKm < 100,
    );
    const hasTransport = shortSegments.length > 0;

    const parallelSteps = hasTransport
      ? ["map", "transport"]
      : ["map"];
    yield { type: "parallel_start", steps: parallelSteps };

    // 并行执行: 同时启动 map 和 transport，各自收集结果
    const parallelPromises: Promise<StepResult>[] = [
      this.executeMapStep(state),
    ];

    if (hasTransport) {
      parallelPromises.push(this.executeTransportStep(shortSegments));
    }

    const results = await Promise.allSettled(parallelPromises);

    // 处理并行结果，流式输出
    for (const result of results) {
      if (result.status === "fulfilled") {
        const { step, output, error } = result.value;
        if (error) {
          state.errors.push(error);
          yield { type: "step_error", step, error };
        } else {
          // 将收集到的文本按行 yield 出来
          if (output) {
            yield { type: "step_start", step };
            yield {
              type: "agent_event",
              step,
              event: { type: "text", content: output },
            };
            yield { type: "step_end", step, output };
          }
          // 更新 state
          if (step === "map") state.mapOutput = output;
          if (step === "transport") state.transportOutput = output;
        }
      } else {
        // Promise.allSettled rejected — 不应该发生，但安全处理
        const agentError: AgentError = {
          agent: "unknown",
          message: String(result.reason),
          recoverable: true,
        };
        state.errors.push(agentError);
      }
    }

    yield { type: "orchestration_end", summary: state };
  }

  /**
   * 实时流式编排 (不并行，但按顺序实时流输出)
   * 适合需要实时看到每个 agent 输出的场景
   */
  async *orchestrateStreaming(
    userInput: string,
  ): AsyncGenerator<OrchestrationEvent> {
    const state: OrchestratorState = {
      userInput,
      origin: "",
      destinations: [],
      errors: [],
      steps: ["route", "map", "transport"],
      currentStep: 0,
    };

    // === Route ===
    yield { type: "step_start", step: "route" };
    try {
      const routeResult = await this.routeAgent.invoke(userInput);
      state.route = {
        routeType: routeResult.routeType,
        locations: routeResult.locations,
        segments: routeResult.segments,
        totalDistanceKm: routeResult.totalDistanceKm,
      };
      yield { type: "step_end", step: "route" };
    } catch (error: any) {
      const agentError: AgentError = {
        agent: "route",
        message: error.message ?? String(error),
        recoverable: false,
      };
      state.errors.push(agentError);
      yield { type: "step_error", step: "route", error: agentError };
      yield { type: "orchestration_end", summary: state };
      return;
    }

    // === Map (实时流) ===
    yield { type: "step_start", step: "map" };
    try {
      let mapText = "";
      const travelPath = state.route!.segments
        .map((s) => s.from)
        .join(" → ");
      for await (const event of this.mapAgent.streamWithLocations(
        travelPath,
        state.route!.locations,
      )) {
        yield { type: "agent_event", step: "map", event };
        if (event.type === "text") mapText += event.content;
      }
      state.mapOutput = mapText;
      yield { type: "step_end", step: "map" };
    } catch (error: any) {
      const agentError: AgentError = {
        agent: "map",
        message: error.message ?? String(error),
        recoverable: true,
      };
      state.errors.push(agentError);
      yield { type: "step_error", step: "map", error: agentError };
    }

    // === Transport (实时流) ===
    const shortSegments = state.route!.segments.filter(
      (seg) => seg.distanceKm < 100,
    );
    if (shortSegments.length > 0) {
      yield { type: "step_start", step: "transport" };
      try {
        let transportText = "";
        const messages = shortSegments.map(
          (seg) =>
            `从${seg.from}到${seg.to}的交通出行方案，两地距离约${seg.distanceKm}公里`,
        );
        for await (const event of this.transportAgent.streamMessages(messages)) {
          yield { type: "agent_event", step: "transport", event };
          if (event.type === "text") transportText += event.content;
        }
        state.transportOutput = transportText;
        yield { type: "step_end", step: "transport" };
      } catch (error: any) {
        const agentError: AgentError = {
          agent: "transport",
          message: error.message ?? String(error),
          recoverable: true,
        };
        state.errors.push(agentError);
        yield { type: "step_error", step: "transport", error: agentError };
      }
    }

    yield { type: "orchestration_end", summary: state };
  }

  // --- 单步执行方法 ---

  async routeOnly(userInput: string): Promise<RouteResponse> {
    return this.routeAgent.invoke(userInput);
  }

  async *mapOnly(
    travelPath: string,
    locations: Array<{ name: string; lat: number; lng: number }>,
  ): AsyncGenerator<AgentEvent> {
    yield* this.mapAgent.streamWithLocations(travelPath, locations);
  }

  async *transportOnly(
    segments: Array<{ from: string; to: string; distanceKm: number }>,
  ): AsyncGenerator<AgentEvent> {
    const messages = segments.map(
      (seg) =>
        `从${seg.from}到${seg.to}的交通出行方案，两地距离约${seg.distanceKm}公里`,
    );
    yield* this.transportAgent.streamMessages(messages);
  }

  // --- 并行执行内部方法 ---

  private async executeMapStep(
    state: OrchestratorState,
  ): Promise<StepResult> {
    try {
      const travelPath = state.route!.segments
        .map((s) => s.from)
        .join(" → ");
      const stream = this.mapAgent.streamWithLocations(
        travelPath,
        state.route!.locations,
      );
      const text = await collectTextFromStream(stream);
      return { step: "map", output: text };
    } catch (error: any) {
      return {
        step: "map",
        error: {
          agent: "map",
          message: error.message ?? String(error),
          recoverable: true,
        },
      };
    }
  }

  private async executeTransportStep(
    segments: Array<{ from: string; to: string; distanceKm: number }>,
  ): Promise<StepResult> {
    try {
      const messages = segments.map(
        (seg) =>
          `从${seg.from}到${seg.to}的交通出行方案，两地距离约${seg.distanceKm}公里`,
      );
      const stream = this.transportAgent.streamMessages(messages);
      const text = await collectTextFromStream(stream);
      return { step: "transport", output: text };
    } catch (error: any) {
      return {
        step: "transport",
        error: {
          agent: "transport",
          message: error.message ?? String(error),
          recoverable: true,
        },
      };
    }
  }
}
