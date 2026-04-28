import { MultiServerMCPClient } from "@langchain/mcp-adapters";

const client = new MultiServerMCPClient({
  amap_mcp_server: {
    command: "npx",
    args: ["-y", "@amap/amap-maps-mcp-server"],
    env: {
      AMAP_MAPS_API_KEY: "ff87404b3efc54f501f905684a38bab4",
    },
  },
});

export const amap_tools = await client.getTools();
