# AI Agent Dome

这是一个使用DeepSeek API的Python项目示例。

## 项目结构

```
├── .env                # 环境变量配置
├── main.py             # 主程序
├── requirements.txt    # 项目依赖
└── test.py             # 测试文件
```

## 安装依赖

```bash
pip install -r requirements.txt
```

## 环境变量配置

在`.env`文件中配置以下环境变量：

```
DEEPSEEK_API_KEY='你的API密钥'
DEEPSEEK_BASE_URL='https://api.deepseek.cn/v1'
```

## 运行项目

```bash
python main.py
```

## 开发指南

1. 使用`python-dotenv`加载环境变量
2. 使用`openai`库调用DeepSeek API