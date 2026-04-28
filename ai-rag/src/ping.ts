import "dotenv/config";
import { RagAgent } from "@agents/rag/index.js";

async function main() {
  console.log("creating RagAgent...");
  const agent = await RagAgent.create();
  console.log("session:", agent.getSessionId());

  console.log("asking...");
  const { answer } = await agent.ask("1+1等于多少？只回答数字");
  console.log("answer:", answer);
}

main().catch(console.error);
