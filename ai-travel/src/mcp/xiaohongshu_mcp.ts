import { MultiServerMCPClient } from "@langchain/mcp-adapters";

const client = new MultiServerMCPClient({
  xiaohongshu: {
    transport: "http",
    url: " http://localhost:18060/mcp",
  },
});

export const xiaohongshu_tools = await client.getTools().catch((e) => {
  console.warn(`[MCP] 小红书服务连接失败: ${e.message}`);
  return [] as any[];
});
