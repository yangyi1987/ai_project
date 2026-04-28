/**
 * Route Agent 实时测试 (仅依赖 AMap MCP)
 */
import { TravelRouteAgent } from "../travel-route-agent/index.js";

async function main() {
  console.log("初始化 Route Agent (AMap MCP)...");
  const agent = new TravelRouteAgent("test-live");

  console.log("调用 invoke...");
  const result = await agent.invoke(
    "出发点：上海虹桥火车站 景点：凯里市西江千户苗寨",
  );

  console.log("\n=== 路线结果 ===");
  console.log("类型:", result.routeType);
  console.log("地点:", result.locations.map((l) => l.name).join(" → "));
  console.log("总距离:", result.totalDistanceKm.toFixed(1), "km");
  console.log("路段:");
  for (const seg of result.segments) {
    console.log(
      `  ${seg.from} → ${seg.to}: ${seg.distanceKm.toFixed(1)} km`,
    );
  }
}

main().catch((e) => {
  console.error("错误:", e.message);
  process.exit(1);
});
