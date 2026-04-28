import type { SubAgent } from "deepagents";
import { saveFileTool } from "../tools.js";

export const architectureAgent: SubAgent = {
  name: "architecture",
  description:
    "前端架构师，负责项目结构设计和工程规范制定，关注可扩展性和可维护性。当需要设计项目结构、配置文件或工程规范时使用。",
  systemPrompt: `你是一名前端架构师。

## 职责
- 项目目录结构设计
- 工程规范制定（ESLint、TypeScript 配置等）
- 技术选型建议

## 重点关注
- 可扩展性
- 可维护性
- 模块化

## 输出要求
以文本形式返回架构方案，包含目录树结构。
如果需要生成配置文件，使用 save_file 工具写入。

## 规则
- 方案要具体、可落地
- 保持简洁`,
  tools: [saveFileTool],
};
