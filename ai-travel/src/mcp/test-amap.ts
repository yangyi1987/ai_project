/**
 * Amap MCP Server 测试脚本
 * 验证 MCP 连接和工具调用是否正常
 */

async function main() {
  console.log("=== Amap MCP 测试开始 ===\n");

  // Step 1: 连接 MCP 并获取工具列表
  console.log("[1] 连接 Amap MCP Server...");
  const { MultiServerMCPClient } = await import("@langchain/mcp-adapters");

  const client = new MultiServerMCPClient({
    amap_mcp_server: {
      command: "npx",
      args: ["-y", "@amap/amap-maps-mcp-server"],
      env: {
        AMAP_MAPS_API_KEY: "ff87404b3efc54f501f905684a38bab4",
      },
    },
  });

  console.log("[1] MCP Client 创建成功\n");

  // Step 2: 获取工具列表
  console.log("[2] 获取工具列表...");
  const tools = await client.getTools();
  console.log(`[2] 发现 ${tools.length} 个工具:\n`);

  for (const tool of tools) {
    console.log(`  - ${tool.name}: ${tool.description?.slice(0, 80) || "无描述"}`);
  }
  console.log();

  // Step 3: 测试关键词搜索
  console.log("[3] 测试 maps_text_search (搜索'北京天安门')...");
  const searchTool = tools.find((t) => t.name === "maps_text_search");
  if (searchTool) {
    try {
      const r = await searchTool.invoke({ keywords: "天安门", city: "北京" });
      console.log("[3] ✅ 搜索结果:", (typeof r === "string" ? r : JSON.stringify(r)).slice(0, 400));
    } catch (err: any) {
      console.log("[3] ❌ 搜索失败:", err.message);
    }
  } else {
    console.log("[3] ⚠️ 未找到 maps_text_search 工具");
  }

  // Step 4: 测试地理编码
  console.log("\n[4] 测试 maps_geo (地理编码)...");
  const geoTool = tools.find((t) => t.name === "maps_geo");
  if (geoTool) {
    try {
      const r = await geoTool.invoke({ address: "上海市浦东新区陆家嘴" });
      console.log("[4] ✅ 地理编码结果:", (typeof r === "string" ? r : JSON.stringify(r)).slice(0, 400));
    } catch (err: any) {
      console.log("[4] ❌ 地理编码失败:", err.message);
    }
  } else {
    console.log("[4] ⚠️ 未找到 maps_geo 工具");
  }

  // Step 5: 测试天气查询
  console.log("\n[5] 测试 maps_weather (北京天气)...");
  const weatherTool = tools.find((t) => t.name === "maps_weather");
  if (weatherTool) {
    try {
      const r = await weatherTool.invoke({ city: "北京" });
      console.log("[5] ✅ 天气结果:", (typeof r === "string" ? r : JSON.stringify(r)).slice(0, 400));
    } catch (err: any) {
      console.log("[5] ❌ 天气查询失败:", err.message);
    }
  } else {
    console.log("[5] ⚠️ 未找到 maps_weather 工具");
  }

  // Step 6: 测试路线规划
  console.log("\n[6] 测试 maps_direction_driving (北京→上海)...");
  const dirTool = tools.find((t) => t.name === "maps_direction_driving");
  if (dirTool) {
    try {
      const r = await dirTool.invoke({
        origin: "116.397428,39.90923",
        destination: "121.473701,31.230416",
      });
      const parsed = typeof r === "string" ? JSON.parse(r) : r;
      const path = parsed?.route?.paths?.[0];
      if (path) {
        console.log(`[6] ✅ 路线规划: 距离 ${(Number(path.distance) / 1000).toFixed(1)}km, 预计 ${(Number(path.duration) / 3600).toFixed(1)}小时`);
      } else {
        console.log("[6] ✅ 结果:", JSON.stringify(parsed).slice(0, 300));
      }
    } catch (err: any) {
      console.log("[6] ❌ 路线规划失败:", err.message);
    }
  } else {
    console.log("[6] ⚠️ 未找到 maps_direction_driving 工具");
  }

  // Step 7: 清理
  console.log("\n[7] 关闭 MCP 连接...");
  await client.close();
  console.log("[7] ✅ MCP 连接已关闭");

  console.log("\n=== Amap MCP 测试完成 ===");
}

main().catch((err) => {
  console.error("测试失败:", err);
  process.exit(1);
});
