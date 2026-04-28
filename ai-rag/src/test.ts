import { RagAgent } from "@agents/rag/index.js";
import "dotenv/config";
import * as readline from "readline";

async function main() {
  console.log("[test] Creating RagAgent...");
  const agent = await RagAgent.create();
  console.log(`[test] Session: ${agent.getSessionId()}`);
  console.log("[test] Type your message (exit to quit):\n");

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const askQuestion = (): void => {
    rl.question("【human】", async (input: string) => {
      const message = input.trim();

      if (!message) {
        askQuestion();
        return;
      }

      if (message === "exit") {
        console.log("[test] Bye");
        rl.close();
        return;
      }

      try {
        const { answer } = await agent.ask(message);
        console.log(`\nAI> ${answer}\n`);
      } catch (error) {
        console.error("[test] error:", error);
      }

      askQuestion();
    });
  };

  rl.on("close", () => {
    process.exit(0);
  });

  askQuestion();
}

main().catch(console.error);
