/**
 * StateGraph Supervisor 测试
 * 简化路线 (2 个地点)，快速验证全链路
 */
import { HumanMessage } from "@langchain/core/messages";
import { createSupervisorGraph } from "./index.js";

/**
 * 1.贵州晴隆兰蛇坡
 * 2.贵州六盘水老王山
 * 3.贵州六盘水龙脊天路
 * 4.贵州安顺牛倒岩
 * 5.贵州安顺大生之眼
 * 6.贵州六盘水滴水岩
 * 7.贵州黔西南马岭河
 * 8.贵州毕节猫儿岩
 * 9.贵州兴义清水河瀑布
 *
 * */

async function main() {
  const userInput =
    // "出发点：上海虹桥火车站；出发时间为：2026年4月28日 08:00; 景点： 贵州晴隆兰蛇坡、贵州六盘水老王山、贵州六盘水龙脊天路、贵州安顺牛倒岩、贵州安顺大生之眼、贵州毕节猫儿岩" ||
    // "出发时间为：2026年4月28日 08:00;出发点：上海虹桥火车站； 景点：贵州晴隆兰蛇坡、凯里西江千户苗寨、贵州六盘水老王山、兴义万峰林、安顺万峰顶" ||
    "交通方式：自驾；出发时间为：2026年4月28日 08:00;出发点：上海虹桥火车站； 景点：贵州晴隆兰蛇坡、贵州六盘水老王山、贵州六盘水龙脊天路、贵州安顺牛倒岩、贵州安顺大生之眼、贵州毕节织金县猫儿岩" ||
    "出发时间为：2026年4月28日 08:00; 出发点：云南昆明; 景点：贵州六盘水老王山";

  console.log(`用户请求: ${userInput}\n`);

  const graph = createSupervisorGraph();

  const stream = await graph.stream(
    {
      messages: [new HumanMessage(userInput)],
      userInput,
    },
    {
      configurable: { thread_id: "test-graph" },
      streamMode: "values" as const,
    },
  );

  for await (const state of stream) {
    const msgs = state.messages;
    const lastMsg = msgs[msgs.length - 1];

    // Route 完成
    if (state.route && !state.mapOutput) {
      console.log("\n── Route 完成 ──");
      console.log(
        `  ${state.route.locations.map((l: any) => l.name).join(" → ")}`,
      );
      console.log(`  总距离: ${state.route.totalDistanceKm.toFixed(1)} km`);
      const hasShort = state.route.segments.some(
        (s: any) => s.distanceKm < 100,
      );
      console.log(`  有短距离路段: ${hasShort}`);
    }

    // Map 完成
    if (state.mapOutput) {
      console.log(`\n── Map 完成 (${state.mapOutput.length} 字) ──`);
    }

    // Transport 完成
    if (state.transportOutput) {
      console.log(
        `\n── Transport 完成 (${state.transportOutput.length} 字) ──`,
      );
    }

    // Finalize (AI 汇总消息)
    if (
      lastMsg &&
      lastMsg._getType() === "ai" &&
      typeof lastMsg.content === "string" &&
      lastMsg.content.includes("路线:")
    ) {
      console.log(`\n${"=".repeat(60)}`);
      console.log("Finalize 汇总:");
      console.log(lastMsg.content);
    }

    // 错误
    if (state.errors && state.errors.length > 0) {
      console.log(
        "  ⚠ 错误:",
        state.errors.map((e) => `${e.agent}: ${e.message}`).join(", "),
      );
    }
  }

  console.log(`\n${"=".repeat(60)}`);
  console.log("StateGraph Supervisor 测试完成");
}

main().catch((e) => {
  console.error("错误:", e);
  process.exit(1);
});
