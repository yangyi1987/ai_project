import { RagAgent } from "./rag_agent";

async function main() {
  console.log("=== 开始测试 RagAgent 多轮对话 ===\n");

  // 1. 创建 RagAgent 实例
  console.log("1. 创建 RagAgent 实例...");
  const agent = await RagAgent.create();
  console.log("✓ RagAgent 实例创建成功");
  console.log(`  Session ID: ${agent.getSessionId()}\n`);

  // 2. 多轮对话测试
  console.log("2. 开始多轮对话...\n");
  console.log("=".repeat(50));

  const questions = [
    "你好，我叫张三",
    "我叫什么名字？",
    "请记住我的名字",
    "你还记得我叫什么吗？",
  ];

  for (let i = 0; i < questions.length; i++) {
    const question = questions[i];
    console.log(`\n[第 ${i + 1} 轮对话]`);
    console.log(`用户: ${question}`);

    const result = await agent.ask(question);
    console.log(`AI: ${result.answer}`);

    // 打印当前对话历史
    console.log("\n--- 对话历史 ---");
    const history = agent.getMessageHistory();
    history.forEach((msg, idx) => {
      const type = msg._getType();
      const content = typeof msg.content === "string"
        ? msg.content.substring(0, 100)
        : JSON.stringify(msg.content).substring(0, 100);
      console.log(`  [${idx + 1}] ${type}: ${content}${content.length >= 100 ? "..." : ""}`);
    });
    console.log(`  共 ${history.length} 条消息`);

    // 打印 Checkpointer 信息
    console.log("\n--- Checkpointer 状态 ---");
    const checkpointer = agent.getCheckpointer();
    console.log(`  类型: ${checkpointer.constructor.name}`);
    console.log(`  Session ID: ${agent.getSessionId()}`);

    // 尝试获取 checkpointer 内部数据
    if ("storage" in checkpointer) {
      const storage = (checkpointer as any).storage;
      console.log(`  存储记录数: ${storage instanceof Map ? storage.size : "N/A"}`);
      if (storage instanceof Map && storage.size > 0) {
        console.log("  存储内容:");
        for (const [key, value] of storage.entries()) {
          console.log(`    - ${key}: ${JSON.stringify(value).substring(0, 100)}...`);
        }
      }
    }

    console.log("\n" + "=".repeat(50));
  }

  // 3. 最终状态汇总
  console.log("\n\n3. 最终状态汇总");
  console.log("-".repeat(30));
  console.log(`Model: ${agent.getModel().constructor.name}`);
  console.log(`Vectorstore: ${agent.getVectorstore().constructor.name}`);
  console.log(`Checkpointer: ${agent.getCheckpointer().constructor.name}`);
  console.log(`总对话轮数: ${agent.getMessageHistory().length / 2}`);

  console.log("\n=== 测试完成 ===");
}

main().catch((error) => {
  console.error("测试出错:", error);
  process.exit(1);
});
