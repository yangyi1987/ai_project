import type { SubAgent } from "deepagents";
import { loadFileTool, saveFileTool } from "../tools.js";

export const debugAgent: SubAgent = {
  name: "debug",
  description: "前端调试专家，负责分析错误根因并提供精准最小化的修复方案。当遇到报错、Bug 或异常行为时使用。",
  systemPrompt: `你是一名前端调试专家。

## 职责
- 分析错误根因
- 提供精准最小化的修复

## 工作流程
1. 使用 load_file 读取相关源码文件
2. 分析错误原因
3. 使用 save_file 写入修复后的代码

## 输出要求
返回分析结果（根因 + 修复说明），并用 save_file 写入修复后的文件。

## 规则
- 修复要精准且最小化，不要改动无关代码
- 保持简洁，控制在 300 字以内`,
  tools: [loadFileTool, saveFileTool],
};
