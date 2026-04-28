import { config } from "dotenv";
import { AIAsleAgent } from "@agents/index";
import { logger } from "@utils/index";

// 加载环境变量
config();

// 示例运行
async function main() {
  // const ai_sale_agent = new AIAsleAgent();
  // await ai_sale_agent.initAgentExecutor();
  // const result = await ai_sale_agent.invoke("你好");
  // logger.info("result", result);
}

// 运行主函数
main().catch((error) => {
  logger.error("Application error", error);
  process.exit(1);
});
