import { tool } from "langchain";
import { z } from "zod";
import fs from "fs";
import path from "path";
import type { SubAgent } from "deepagents";

// ─── 输出目录配置 ─────────────────────────────────────────────────────────

let outputDir = process.cwd();

/**
 * 设置 subAgent 文件输出的根目录。
 * mainAgent 初始化时调用，subAgent 使用相对路径写文件时自动解析到此目录。
 */
export function setOutputDir(dir: string): void {
  outputDir = path.resolve(dir);
}

/**
 * 将路径解析为绝对路径：绝对路径原样返回，相对路径基于 outputDir 解析
 */
function resolvePath(filePath: string): string {
  return path.isAbsolute(filePath) ? filePath : path.join(outputDir, filePath);
}

// ─── 工具定义 ─────────────────────────────────────────────────────────────
// 注意：工具名刻意避开 deepagents 框架保留名（write_file / read_file / list_files）

export const saveFileTool = tool(
  async ({ file_path, content }) => {
    const fullPath = resolvePath(file_path);
    try {
      const dir = path.dirname(fullPath);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(fullPath, content, "utf-8");
      return `Successfully wrote ${content.length} chars to ${file_path}`;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return `Error writing file ${file_path}: ${msg}`;
    }
  },
  {
    name: "save_file",
    description:
      "将代码内容写入指定文件路径，会自动创建不存在的目录。支持绝对路径和相对路径（相对于输出目录）。",
    schema: z.object({
      file_path: z.string().describe("文件路径，如 components/Button.tsx"),
      content: z.string().describe("文件内容（完整代码）"),
    }),
  },
);

export const loadFileTool = tool(
  async ({ file_path }) => {
    const fullPath = resolvePath(file_path);
    try {
      const content = fs.readFileSync(fullPath, "utf-8");
      return content;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return `Error reading file ${fullPath}: ${msg}`;
    }
  },
  {
    name: "load_file",
    description:
      "读取指定文件路径的内容。支持绝对路径和相对路径（相对于输出目录）。",
    schema: z.object({
      file_path: z.string().describe("文件路径，如 components/Button.tsx"),
    }),
  },
);

export const dirListTool = tool(
  async ({ dir_path }) => {
    const fullPath = resolvePath(dir_path);
    try {
      const entries = fs.readdirSync(fullPath, { withFileTypes: true });
      return entries
        .map((e) => `${e.name}${e.isDirectory() ? "/" : ""}`)
        .join("\n");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return `Error listing ${dir_path}: ${msg}`;
    }
  },
  {
    name: "dir_list",
    description:
      "列出指定目录下的文件和子目录。支持绝对路径和相对路径。",
    schema: z.object({
      dir_path: z.string().describe("目录路径"),
    }),
  },
);

export type { SubAgent };
