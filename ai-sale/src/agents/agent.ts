import { AIMessage, createAgent } from "langchain";
import { ChatDeepSeek } from "@langchain/deepseek";
import { MemorySaver } from "@langchain/langgraph";
import dotenv from "dotenv";
dotenv.config();

const checkpointer = new MemorySaver();

class AgentDome {
  model: ChatDeepSeek;
  agent: ReturnType<typeof createAgent>;

  constructor() {
    this.model = new ChatDeepSeek({
      apiKey: process.env.DEEPSEEK_API_KEY,
      model: "deepseek-chat",
      temperature: 0.7,
    });
    this.agent = createAgent({
      model: this.model,
      tools: [],
      checkpointer: checkpointer,
    });
  }

  async invoke(query: string): Promise<AIMessage> {
    const result = await this.agent.invoke({
      messages: [{ role: "user", content: query }],
    });
    console.log(result);
    return result;
  }
}

async function main() {
  console.log("Starting agent test...");
  const agentDemo = new AgentDome();
  const result = await agentDemo.invoke("你好");
  console.log("result", result);

  const result2 = await agentDemo.invoke("你好");
  console.log("result2", result2);
}

main().catch((e) => {
  console.error(e);
});
