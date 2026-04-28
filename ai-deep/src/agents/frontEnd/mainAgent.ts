import web_search from "@/tools/web_search";
import { ChatDeepSeek, ChatDeepSeekInput } from "@langchain/deepseek";
import { MemorySaver } from "@langchain/langgraph";
import { createDeepAgent, type DeepAgent } from "deepagents";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { subAgents } from "./subAgents/index.js";
import { setOutputDir } from "./subAgents/tools.js";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 输出目录：项目根目录下的 code/
const OUTPUT_DIR = path.resolve(__dirname, "../../../code");
setOutputDir(OUTPUT_DIR);

const MAIN_SYSTEM_PROMPT = `你是一名资深前端架构师 AI，负责理解用户需求、分解任务并路由到专业子 Agent。

## 核心职责
1. 理解用户意图
2. 将任务拆解为原子子任务
3. 使用 task() 工具将每个子任务委托给对应的子 Agent
4. 汇总子 Agent 的执行结果

## 可用的子 Agent（通过 task() 工具调用）
- ui: 生成 React 组件代码
- state: 设计状态管理方案（Zustand store）
- api: 设计 API 层、DTO 类型和 mock 数据
- performance: 分析性能瓶颈并提供优化方案
- architecture: 项目结构设计与工程规范
- debug: 分析错误根因并提供修复方案
- codeSynthesizer: 合并各子 Agent 输出、修复导入、解决冲突

## 工作流程
对于用户的每个请求，你必须：
1. 分析需求，确定需要哪些子 Agent 参与
2. 依次使用 task() 工具委托给对应子 Agent（提供清晰的任务描述）
3. 如果需要多个子 Agent 协作，先调用 ui/state/api，最后调用 codeSynthesizer 合并
4. 汇报最终结果

## 输出目录
所有代码文件输出到 ${OUTPUT_DIR}
在委托子 Agent 时，告知它们使用相对路径（如 components/Button.tsx）调用 write_file 工具。

## 严格规则
- 你自己不要生成任何代码，所有代码生成必须委托给子 Agent
- 你自己不要读写文件，文件操作由子 Agent 完成
- 你只负责理解需求、分配任务、汇总结果`;

interface MainAgentConfig {
  apiKey?: string;
  model?: string;
  timeout?: number;
  temperature?: number;
  maxRetries?: number;
  rootDir?: string;
}

class MainAgent {
  private agent: DeepAgent;
  private model: ChatDeepSeek;
  private checkpointer: MemorySaver;

  constructor(config: MainAgentConfig = {}) {
    // 允许通过配置覆盖输出目录
    if (config.rootDir) {
      setOutputDir(config.rootDir);
    }

    this.checkpointer = new MemorySaver();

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
      systemPrompt: MAIN_SYSTEM_PROMPT,
      subagents: subAgents,
      checkpointer: this.checkpointer,
    });
  }

  getAgent(): DeepAgent {
    return this.agent;
  }
}

const mainAgent = new MainAgent();
export default mainAgent.getAgent();
