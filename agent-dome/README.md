# TypeScript Node 项目

这是一个基础的 TypeScript Node 项目，已配置好所有必要的设置，可以直接开始开发。支持通过dotenv从.env文件加载环境变量。

## 项目结构

```
├── dist/            # 编译后的JavaScript文件
├── src/             # TypeScript源代码
│   ├── index.ts     # 主入口文件
│   └── env-demo.ts  # 环境变量使用示例
├── .env             # 环境变量文件（不应提交到版本控制）
├── .env.example     # 环境变量示例文件（可提交到版本控制）
├── package.json     # 项目依赖和脚本
├── tsconfig.json    # TypeScript配置
└── README.md        # 项目说明
```

## 安装依赖

```bash
npm install
```

## 可用脚本

- **开发模式运行**：直接运行TypeScript代码
  ```bash
  npm run dev
  ```

- **构建项目**：将TypeScript编译为JavaScript
  ```bash
  npm run build
  ```

- **运行编译后的代码**：
  ```bash
  npm start
  ```

## TypeScript配置

项目使用了以下TypeScript配置：

- 目标：ES2020
- 模块系统：NodeNext
- 严格模式：启用
- 源码映射：启用
- 输出目录：./dist
- 源码目录：./src

可以根据需要在`tsconfig.json`中调整这些配置。

## 环境变量配置

项目使用dotenv加载环境变量，支持从.env文件中读取配置：

1. 复制`.env.example`文件并重命名为`.env`
2. 根据需要修改`.env`文件中的配置值

### 环境变量使用示例

在代码中可以通过`process.env`访问环境变量：

```typescript
// 导入并配置dotenv
import dotenv from 'dotenv';
dotenv.config();

// 访问环境变量
const appName = process.env.APP_NAME || '默认应用名称';
const dbHost = process.env.DB_HOST || 'localhost';
```

### 运行环境变量示例

```bash
# 运行环境变量示例程序
npm run dev:env
```

这将执行`env-demo.ts`文件，展示如何加载和使用环境变量。

也可以使用通用的dev命令运行任意TypeScript文件：

```bash
npm run dev -- src/your-file.ts
```