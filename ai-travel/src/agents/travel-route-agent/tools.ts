import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { optimizeRoute } from "./optimizer.js";

export const optimizeRouteTool = tool(
  async ({ locations, routeType, startLocation }) => {
    const result = await optimizeRoute(locations, routeType, startLocation);
    return JSON.stringify(result, null, 2);
  },
  {
    name: "optimize_route",
    description:
      "计算多个旅游地点的最优访问顺序，避免绕路和回头路。支持环线（返回起点）和单向线路（不返回起点）两种模式。使用真实地理坐标和TSP优化算法（最近邻+2-opt）确定最优路线。",
    schema: z.object({
      locations: z
        .array(z.string())
        .describe(
          "要访问的地点名称列表，如 ['天津', '济南', '青岛']",
        ),
      routeType: z
        .enum(["circular", "one-way"])
        .describe("路线类型：circular=环线（返回起点），one-way=单向线路"),
      startLocation: z
        .string()
        .optional()
        .describe(
          "出发地点/起点（如用户指定了出发地点则必须传入）。不要将起点放入 locations 数组。如果不指定，算法会自动选择最优起点。",
        ),
    }),
  },
);
