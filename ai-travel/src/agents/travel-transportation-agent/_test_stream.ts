import { TravelTransportationAgent } from "./index.js";

async function main() {
  console.log("初始化 agent...\n");

  const agent = new TravelTransportationAgent();

  const from = "贵州六盘水老王山";
  const to = "贵州晴隆兰蛇坡";

  console.log(`查询: ${from} → ${to}\n`);
  console.log("─".repeat(50));

  process.stdout.write("🤖 ");
  for await (const evt of agent.stream(`从${from}到${to}的交通出行方案`)) {
    switch (evt.type) {
      case "text":
        process.stdout.write(evt.content);
        break;
      case "tool_start":
        process.stdout.write(`\n\n┌─ 🔧 调用工具: ${evt.name}\n`);
        try {
          const obj = JSON.parse(evt.input);
          const formatted = Object.entries(obj)
            .map(([k, v]) => `│   ${k}: ${JSON.stringify(v)}`)
            .join("\n");
          process.stdout.write(`│ 输入:\n${formatted}\n`);
        } catch {
          process.stdout.write(`│ 输入: ${evt.input}\n`);
        }
        break;
      case "tool_end":
        process.stdout.write(`│ 结果: `);
        const output =
          evt.output.length > 500
            ? evt.output.slice(0, 500) + "..."
            : evt.output;
        process.stdout.write(output);
        process.stdout.write(`\n└─ 完成\n\n🤖 `);
        break;
    }
  }

  console.log("\n\n" + "─".repeat(50));
  console.log("完成");
}

main().catch((err) => {
  console.error("错误:", err);
  process.exit(1);
});
