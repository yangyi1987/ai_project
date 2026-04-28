import { HumanMessage } from "@langchain/core/messages";
import { createSupervisorGraph } from "./supervisor/index.js";

async function main() {
  const userInput =
    "出发点：上海虹桥火车站 景点：贵州晴隆兰蛇坡、凯里市西江千户苗寨、贵州六盘水老王山、兴义万峰林、安顺万峰顶";

  console.log(`用户请求: ${userInput}\n`);
  console.log("=".repeat(60));

  const graph = createSupervisorGraph();

  const config = {
    configurable: { thread_id: "main" },
    streamMode: "values" as const,
  };

  const stream = await graph.stream(
    {
      messages: [new HumanMessage(userInput)],
      userInput,
    },
    config,
  );

  for await (const event of stream) {
    // 打印每步的 state 变化
    const msgs = event.messages;
    const lastMsg = msgs[msgs.length - 1];

    if (event.route && !event.mapOutput) {
      console.log("\n▸ 路线优化完成:");
      console.log(
        `  ${event.route.locations.map((l: any) => l.name).join(" → ")}`,
      );
      console.log(`  总距离: ${event.route.totalDistanceKm.toFixed(1)} km`);
    }

    if (event.mapOutput && event.route && !event.transportOutput) {
      console.log("\n▸ 路线规划完成");
    }

    if (event.transportOutput) {
      console.log("\n▸ 交通方案完成");
    }

    // 最后一条 AI 消息 (finalize 产出)
    if (
      lastMsg &&
      typeof lastMsg.content === "string" &&
      lastMsg.content.includes("路线:")
    ) {
      console.log(`\n${"=".repeat(60)}`);
      console.log("编排完成 — 结果汇总:");
      console.log(lastMsg.content);
    }

    // 错误
    if (event.errors && event.errors.length > 0) {
      console.log("\n⚠ 错误:");
      for (const err of event.errors) {
        console.log(`  - ${err.agent}: ${err.message}`);
      }
    }
  }
}

main();
