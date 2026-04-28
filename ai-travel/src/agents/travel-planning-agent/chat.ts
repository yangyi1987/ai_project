import { TravelPlanningAgent } from "./index.js";

const agent = new TravelPlanningAgent("cli-chat");
const rl = require("readline").createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log("=== 行程规划 Agent ===");
console.log("请输入出行需求（如：五一假期从上海去杭州，3天2晚，两人出行）");
console.log("输入 exit 退出\n");

function prompt() {
  rl.question("你：", async (input: string) => {
    if (input.trim().toLowerCase() === "exit") {
      rl.close();
      return;
    }

    try {
      process.stdout.write("\nAgent：");
      for await (const event of agent.streamPlan(input)) {
        if (event.type === "text") {
          process.stdout.write(event.content);
        }
      }
      console.log("\n");
    } catch (err: any) {
      console.error(`\n错误：${err.message}`);
    }

    prompt();
  });
}

prompt();
