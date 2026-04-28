# AI RAG Application

基于 LangChain 的 AI RAG（检索增强生成）应用。

## 项目结构

```
ai-rag/
├── src/
│   ├── config/           # 配置管理
│   ├── agents/           # LangChain Agents
│   ├── chains/           # LangChain Chains
│   ├── tools/            # 自定义工具
│   ├── prompts/          # Prompt 模板
│   ├── utils/            # 工具函数
│   ├── types/            # TypeScript 类型定义
│   ├── core/             # 核心工具
│   ├── db/               # 数据库
│   └── index.ts          # 入口文件
├── tests/                # 测试文件
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── eslint.config.js
└── .gitignore
```

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，填入你的 API Keys
```

### 3. 运行开发模式

```bash
npm run dev
```

### 4. 构建生产版本

```bash
npm run build
npm start
```

## 主要功能

- **RAG 检索增强生成**: 基于向量数据库的文档检索
- **文档处理**: 文本分割与向量化
- **多模型支持**: DeepSeek / OpenAI / Ollama

## 技术栈

- Node.js 18+
- TypeScript 5.6+
- LangChain 0.3+
- Vitest (测试)

## License

MIT
