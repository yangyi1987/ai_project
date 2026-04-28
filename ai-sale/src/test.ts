import { ChatDeepSeek } from "@langchain/deepseek";
import { Command, MemorySaver } from "@langchain/langgraph";
import dotenv from "dotenv";
import { createAgent, humanInTheLoopMiddleware } from "langchain";
import process from "node:process";

dotenv.config();

async function main() {
  const agent = createAgent({
    model: new ChatDeepSeek({
      apiKey: process.env.DEEPSEEK_API_KEY,
    }),
    tools: [],
    middleware: [
      humanInTheLoopMiddleware({
        interruptOn: {
          send_email: {
            allowEdit: true,
            allowRespond: true,
          },
          delete_database: {
            allowAccept: true,
            allowEdit: true,
            allowRespond: true,
          },
          // Auto-approve safe operations
          search: false,
        },
      }),
    ],
    checkpointer: new MemorySaver(),
  });

  const config = { configurable: { thread_id: "some_id" } };

  // Agent will pause and wait for approval before executing sensitive tools
  let result = await agent.invoke(
    { messages: [{ role: "user", content: "Send an email to the team" }] },
    config,
  );
  console.log("result", result);

  result = await agent.invoke(
    new Command({ resume: { decisions: [{ type: "approve" }] } }),
    config, // Same thread ID to resume the paused conversation
  );
  console.log("result", result);
}

main().then((res) => {
  console.log("lll", res);
});
