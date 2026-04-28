# AI Customer Service

基于 TypeScript 和 LangChain 的 AI 客服系统。

## 功能特性

- 🤖 集成 Claude AI 模型
- 💬 实时对话交互
- 📝 对话历史记录
- 🔒 会话管理
- 🚀 RESTful API

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env` 并配置你的 Anthropic API Key：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```
ANTHROPIC_API_KEY=your_api_key_here
PORT=3000
```

### 3. 启动开发服务器

```bash
npm run dev
```

### 4. 构建

```bash
npm run build
```

### 5. 启动生产服务器

```bash
npm start
```

## API 端点

### 健康检查
```
GET /health
```

### 发送消息
```
POST /api/chat
Content-Type: application/json

{
  "userId": "user123",
  "message": "你好，有什么可以帮助你的？"
}
```

### 获取对话历史
```
GET /api/history/:userId
```

### 清除对话
```
DELETE /api/history/:userId
```

## 项目结构

```
src/
├── core/           # 核心应用配置
├── services/       # 业务逻辑服务
├── types/          # TypeScript 类型定义
├── utils/          # 工具函数
└── index.ts        # 入口文件
```

## 技术栈

- **语言**: TypeScript
- **AI框架**: LangChain
- **AI模型**: Claude (Anthropic)
- **Web框架**: Express
- **运行时**: Node.js

## 许可证

ISC
