# AI Sales Assistant

基于 LangChain 的 AI 销售助手项目。

## 项目结构

```
ai-sale/
├── src/
│   ├── config/           # 配置管理
│   ├── agents/           # LangChain Agents
│   ├── chains/           # LangChain Chains
│   ├── tools/            # 自定义工具
│   ├── prompts/          # Prompt 模板
│   ├── utils/            # 工具函数
│   ├── types/            # TypeScript 类型定义
│   └── index.ts          # 入口文件
├── tests/                # 测试文件
├── package.json
├── tsconfig.json
├── .env.example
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
# 编辑 .env 文件，填入你的 OPENAI_API_KEY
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

- **基础对话链**: 简单的问答对话
- **Agent**: 带工具调用的智能代理
- **自定义工具**:
  - 产品搜索
  - 价格计算
  - 客户查询

## 技术栈

- Node.js 18+
- TypeScript 5.6+
- LangChain 0.3+
- Vitest (测试)

## License

MIT
