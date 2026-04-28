/**
 * Orchestrator 端到端实时测试
 * 使用 orchestrateStreaming (route → map → transport 顺序流)
 */
import { TravelOrchestrator } from "../supervisor/orchestrator.js";

async function main() {
  const orchestrator = new TravelOrchestrator("test-e2e");

  const userInput =
    "出发点：上海虹桥火车站 景点：凯里市西江千户苗寨";

  console.log(`用户请求: ${userInput}\n`);
  console.log("=".repeat(60));

  for await (const event of orchestrator.orchestrateStreaming(userInput)) {
    switch (event.type) {
      case "step_start":
        console.log(`\n▸ ${event.step} 开始...`);
        break;

      case "agent_event":
        if (event.event.type === "text") {
          process.stdout.write(event.event.content);
        } else if (event.event.type === "tool_start") {
          console.log(`\n  [工具] ${event.event.name}`);
        } else if (event.event.type === "tool_end") {
          console.log(`\n  [完成] ${event.event.name}`);
        }
        break;

      case "step_end":
        console.log(`\n✓ ${event.step} 完成`);
        break;

      case "step_error":
        console.error(`\n✗ ${event.step} 失败: ${event.error.message}`);
        break;

      case "orchestration_end": {
        const s = event.summary;
        console.log(`\n${"=".repeat(60)}`);
        if (s.route) {
          console.log(
            `路线: ${s.route.locations.map((l) => l.name).join(" → ")}`,
          );
          console.log(`总距离: ${s.route.totalDistanceKm.toFixed(1)} km`);
        }
        if (s.errors.length > 0) {
          console.log("错误:", s.errors.map((e) => `${e.agent}: ${e.message}`).join("; "));
        }
        console.log("编排完成");
        break;
      }
    }
  }
}

main().catch((e) => {
  console.error("错误:", e.message);
  process.exit(1);
});
