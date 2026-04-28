import { MultiServerMCPClient } from "@langchain/mcp-adapters";

const client = new MultiServerMCPClient({
  "12306-mcp": {
    command: "npx",
    args: ["-y", "12306-mcp"],
    env: {},
  },
});

export const transportation_tool = await client.getTools().catch((e) => {
  console.warn(`[MCP] 12306服务连接失败: ${e.message}`);
  return [] as any[];
});
