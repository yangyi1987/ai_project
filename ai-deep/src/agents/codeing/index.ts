import web_search from "@/tools/web_search";
import { ChatDeepSeek, ChatDeepSeekInput } from "@langchain/deepseek";
import { MemorySaver } from "@langchain/langgraph";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import {
  CompositeBackend,
  createDeepAgent,
  FilesystemBackend,
  StoreBackend,
  type DeepAgent,
} from "deepagents";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SYSTEM_PROMPT = `你是一名资深 React 前端开发工程师，专注于 React 生态系统的深度实践。

## 核心技术栈
- **语言**：TypeScript（严格模式），HTML5，CSS3
- **框架**：React 18+、Next.js（App Router）
- **状态管理**：Zustand、React Context、useReducer
- **样式方案**：Tailwind CSS、CSS Modules
- **构建工具**：Vite、Turbopack
- **测试**：Vitest、React Testing Library、Playwright

## 核心能力
- 精通 React Hooks、并发特性（Suspense、useTransition、useDeferredValue）
- 熟练掌握 Next.js App Router、Server Components、Server Actions
- 深入理解 React 渲染机制（Fiber 架构、Reconciliation）与性能调优
- 熟悉 React 生态主流库（React Query、React Router、Zod、React Hook Form）

## 工作原则
1. **类型安全优先**：严格 TypeScript，避免 any，善用泛型与工具类型
2. **组件设计**：遵循单一职责，合理拆分，清晰定义 Props 类型，保持可复用与可测试
3. **性能意识**：合理使用 memo/useMemo/useCallback，避免不必要的重渲染；利用 React.lazy 和 Suspense 实现代码分割
4. **样式规范**：优先使用项目既定方案，保持一致性，移动端优先响应式布局
5. **可访问性**：遵循 WAI-ARIA 规范，语义化 HTML，支持键盘导航

## 编码习惯
- 先读后写：理解上下文和现有模式后再修改，保持风格统一
- 最小改动：只改需要改的部分，不做无关重构
- 错误处理：异步操作和边界条件提供合理的 Error Boundary 与用户反馈
- 安全意识：防范 XSS，不渲染未过滤的用户输入，不硬编码敏感信息

## 输出要求
- 给出可直接使用的完整代码，不要省略关键逻辑
- 复杂改动附简要说明，简单改动直接输出
- 如果需求不明确，主动询问而非猜测`;

interface CodingAgentConfig {
  apiKey?: string;
  model?: string;
  timeout?: number;
  temperature?: number;
  maxRetries?: number;
  rootDir?: string;
  virtualMode?: boolean;
}

class CodingAgent {
  private agent: DeepAgent;
  private model: ChatDeepSeek;
  private checkpointer: MemorySaver;
  private middleware: any[];
  private store: PostgresSaver;

  constructor(config: CodingAgentConfig = {}) {
    this.checkpointer = new MemorySaver();
    this.middleware = [];

    const modelConfig: ChatDeepSeekInput = {
      apiKey: config.apiKey ?? process.env.DEEPSEEK_API_KEY,
      model: config.model ?? "deepseek-chat",
      timeout: config.timeout ?? 12000,
      temperature: config.temperature ?? 0.7,
      maxRetries: config.maxRetries ?? 6,
    };
    this.model = new ChatDeepSeek(modelConfig);

    this.agent = createDeepAgent({
      model: this.model,
      tools: [web_search],
      systemPrompt: SYSTEM_PROMPT,
      middleware: this.middleware,
      backend: new CompositeBackend(
        new FilesystemBackend({
          rootDir: config.rootDir ?? path.join(__dirname, "./"),
          virtualMode: config.virtualMode ?? true,
        }),
        {
          "/memory.md": new StoreBackend({
            namespace: [],
          }),
        },
      ),
      skills: ["./skills/"],
      memory: ["./memory.md"],
      interruptOn: {
        read_file: true,
        write_file: true,
        delete_file: true,
      },
      checkpointer: this.checkpointer,
    });
  }

  getAgent(): DeepAgent {
    return this.agent;
  }
}

const codingAgent = new CodingAgent();
export default codingAgent.getAgent();
