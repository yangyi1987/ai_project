import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";

// 产品查询工具
export const productSearchTool = new DynamicStructuredTool({
  name: "product_search",
  description: "根据关键词搜索产品信息",
  schema: z.object({
    keyword: z.string().describe("搜索关键词"),
    category: z.string().optional().describe("产品类别"),
  }),
  func: async ({ keyword, category: _category }) => {
    // 模拟产品搜索
    const products = [
      {
        id: "1",
        name: "企业版套餐",
        price: 9999,
        features: ["无限用户", "优先支持"],
      },
      {
        id: "2",
        name: "专业版套餐",
        price: 4999,
        features: ["100用户", "标准支持"],
      },
      {
        id: "3",
        name: "基础版套餐",
        price: 1999,
        features: ["10用户", "基础支持"],
      },
    ];

    const filtered = products.filter(
      (p) =>
        p.name.includes(keyword) || p.features.some((f) => f.includes(keyword)),
    );

    return JSON.stringify(filtered, null, 2);
  },
});

// 价格计算工具
export const priceCalculatorTool = new DynamicStructuredTool({
  name: "price_calculator",
  description: "根据产品ID和数量计算总价及折扣",
  schema: z.object({
    productId: z.string().describe("产品ID"),
    quantity: z.number().min(1).describe("购买数量"),
    discountCode: z.string().optional().describe("折扣码"),
  }),
  func: async ({ productId, quantity, discountCode }) => {
    const prices: Record<string, number> = {
      "1": 9999,
      "2": 4999,
      "3": 1999,
    };

    const basePrice = prices[productId] || 0;
    let totalPrice = basePrice * quantity;

    // 应用折扣
    if (discountCode === "VIP20") {
      totalPrice *= 0.8;
    } else if (discountCode === "SAVE10") {
      totalPrice *= 0.9;
    }

    return JSON.stringify(
      {
        productId,
        quantity,
        unitPrice: basePrice,
        totalPrice,
        currency: "CNY",
      },
      null,
      2,
    );
  },
});

// 客户信息查询工具
export const customerLookupTool = new DynamicStructuredTool({
  name: "customer_lookup",
  description: "根据客户ID或名称查询客户信息",
  schema: z.object({
    customerId: z.string().optional().describe("客户ID"),
    customerName: z.string().optional().describe("客户名称"),
  }),
  func: async ({ customerId, customerName }) => {
    // 模拟客户数据
    const customers = [
      { id: "C001", name: "张三", company: "科技公司A", level: "VIP" },
      { id: "C002", name: "李四", company: "贸易公司B", level: "标准" },
    ];

    const customer = customers.find(
      (c) => c.id === customerId || c.name === customerName,
    );

    return JSON.stringify(customer || { error: "未找到客户" }, null, 2);
  },
});

// 导出所有工具
export const salesTools = [
  productSearchTool,
  priceCalculatorTool,
  customerLookupTool,
];
