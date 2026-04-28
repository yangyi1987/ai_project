# Python Web应用示例

这是一个使用Flask框架构建的简单Python Web应用示例，用于演示基本的Web开发和调试流程。

## 项目结构

```
.
├── app                     # 应用主目录
│   ├── controllers        # 控制器目录
│   ├── models             # 数据模型目录
│   ├── static             # 静态资源目录
│   └── templates          # HTML模板目录
├── tests                  # 测试目录
├── app.py                 # 应用入口文件
├── requirements.txt       # 项目依赖
└── README.md              # 项目说明文档
```

## 功能特性

- 基于Flask的Web应用框架
- MVC架构设计
- RESTful API示例
- 简单的前端页面展示

## 安装与运行

### 环境要求

- Python 3.8+
- pip包管理器

### 安装步骤

1. 克隆或下载项目代码

2. 创建并激活虚拟环境（推荐）

   ```bash
   python -m venv venv
   source venv/bin/activate  # 在Windows上使用: venv\Scripts\activate
   ```

3. 安装项目依赖

   ```bash
   pip install -r requirements.txt
   ```

4. 运行应用

   ```bash
   python app.py
   ```

5. 在浏览器中访问 http://localhost:5000

## 本地调试

### 使用IDE调试

1. 在PyCharm或VS Code中打开项目
2. 配置调试器指向app.py
3. 设置断点并启动调试会话

### 使用Flask内置调试器

应用默认启用了Flask的调试模式，当代码发生错误时会显示详细的错误信息和交互式调试器。

## API文档

### GET /api/hello

返回一个问候消息。

**参数：**

- `name` (可选): 要问候的名称，默认为"世界"

**响应示例：**

```json
{
  "message": "你好，世界!",
  "status": "success"
}
```

## 项目扩展

以下是一些可能的项目扩展方向：

1. 添加数据库集成（SQLAlchemy）
2. 实现用户认证系统
3. 扩展API功能
4. 添加更多前端交互
5. 实现单元测试和集成测试

## 许可证

MIT