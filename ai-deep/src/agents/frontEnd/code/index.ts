import dotenv from "dotenv";
import mainAgent from "../mainAgent.js";

dotenv.config();

// ─── 任务描述 ─────────────────────────────────────────────────────────────────

const TASK = `请为 React H5 商城 App 创建完整首页。

## 页面需求
1. **顶部搜索栏**：带搜索图标、placeholder、可点击跳转搜索页
2. **轮播图**：自动轮播、手动滑动、指示器圆点
3. **分类导航**：2 行 × 5 列网格，图标 + 文字（推荐、数码、服饰、美妆、食品、家居、母婴、运动、图书、更多）
4. **限时秒杀区**：倒计时（时:分:秒）、横向滚动商品卡片（图片、名称、价格）
5. **商品推荐瀑布流**：双列瀑布流布局、商品图、标题、价格、销量
6. **底部 TabBar**：首页、分类、购物车（带角标）、我的

## 技术栈
- React 18 + TypeScript + Tailwind CSS
- Zustand 状态管理
- 移动端 H5 适配（viewport、rem/vw）

## 输出要求
- 每个组件独立文件，使用 write_file 工具写入
- 包含 store 层（Zustand）
- 包含 mock 数据和类型定义
- App.tsx 作为入口组合所有组件
- 所有代码可直接运行

IMPORTANT: 请使用 task() 委托给子 Agent：
- 委托 ui agent 生成所有 React 组件
- 委托 state agent 生成 Zustand store
- 委托 api agent 生成类型定义和 mock 数据
- 最后委托 codeSynthesizer 合并所有代码`;

// ─── 主流程 ─────────────────────────────────────────────────────────────────

async function main() {
  console.log("=== Frontend MainAgent — H5 商城首页生成 ===\n");
  console.log("正在执行任务...\n");

  const result = await mainAgent.invoke({
    messages: [{ role: "user", content: TASK }],
  });

  // subAgent 的 write_file 工具已直接将文件写入磁盘
  // 打印最终结果
  const messages = result.messages as Array<{ content: string }>;
  const lastMsg = messages[messages.length - 1];
  console.log("\nAgent 最终响应:\n");
  console.log(lastMsg.content);

  console.log("\n=== 完成 ===");
}

main().catch((err) => {
  console.error("执行失败:", err);
  process.exit(1);
});
