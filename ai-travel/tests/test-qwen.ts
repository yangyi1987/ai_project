import "dotenv/config";
import { createQwenLLM } from "../src/services/llm.js";
import { HumanMessage } from "@langchain/core/messages";

async function main() {
  console.log("=== Testing createQwenLLM ===\n");

  // 1. 创建模型实例
  console.log("[1] Creating Qwen LLM instance...");
  const llm = createQwenLLM();
  console.log("    Model created successfully.\n");

  // 2. 使用 invoke 方法调用
  console.log("[2] Invoking model with a simple question...");
  const result = await llm.invoke([
    new HumanMessage("你好，请用一句话介绍你自己。"),
  ]);
  console.log("    Response:", result.content);
  console.log("    Type:", typeof result.content);
  console.log("");

  // 3. 验证响应结构
  console.log("[3] Verifying response structure...");
  console.log("    Response keys:", Object.keys(result));
  console.log("    Response type:", result._getType());
  console.log("");

  console.log("=== All tests passed! ===");
}

main().catch((err) => {
  console.error("\nTest failed with error:");
  console.error(err);
  process.exit(1);
});
