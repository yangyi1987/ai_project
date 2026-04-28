# Stock Agent

基于LangChain和OpenAI的股票分析代理应用。

## 功能特性

- 使用OpenAI API进行股票分析
- 基于TypeScript开发
- 支持ESM模块
- 使用dotenv管理环境变量

## 技术栈

- Node.js
- TypeScript
- LangChain
- OpenAI API
- dotenv

## 安装

```bash
# 克隆仓库
git clone <repository-url>
cd stock-agent

# 安装依赖
npm install
```

## 配置

在项目根目录创建`.env`文件并配置以下环境变量：

```
OPENAI_API_KEY=your_openai_api_key_here
NODE_ENV=development
PORT=3000
```

## 使用方法

### 开发模式

```bash
npm run dev
```

### 构建项目

```bash
npm run build
```

### 运行构建后的项目

```bash
npm start
```

## 项目结构

```
stock-agent/
├── dist/               # 编译后的JavaScript文件
├── src/                # TypeScript源代码
│   └── index.ts        # 应用入口文件
├── .env                # 环境变量配置
├── package.json        # 项目配置和依赖
├── tsconfig.json       # TypeScript配置
└── README.md           # 项目说明文档
```

## 开发指南

1. 在`src/`目录下创建新的模块和功能
2. 使用`npm run dev`启动开发服务器，支持热重载
3. 修改`.env`文件配置环境变量

## 许可证

ISC