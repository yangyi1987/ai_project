# LangChain 示例代码集合

本项目包含了基于 LangChain 框架的多个示例代码，展示了 LangChain 的核心功能和使用方法。这些示例代码基于 [LangChain 中文文档](https://python.langchain.com.cn/docs/get_started/quickstart) 创建。

## 示例文件说明

本项目包含以下示例文件：

1. **test.py** - 基础示例，展示了 LangChain 的基本用法，包括：
   - LLM 和 ChatModel 的基本使用
   - 提示模板的创建和使用
   - 消息格式化

2. **langchain_chain_example.py** - 链式调用示例，展示了：
   - 简单的 LLMChain 使用
   - SimpleSequentialChain 顺序链
   - 多输入的 SequentialChain

3. **langchain_agent_example.py** - 代理功能示例，展示了：
   - 基本代理的创建和使用
   - 带有记忆功能的代理
   - 工具使用（如 llm-math）

4. **langchain_memory_example.py** - 记忆功能示例，展示了：
   - 基本的对话缓冲记忆
   - 对话摘要记忆
   - 对话窗口记忆

5. **langchain_rag_example.py** - 检索增强生成(RAG)示例，展示了：
   - 文档加载和分割
   - 向量存储和检索
   - 基于文档的问答

## 使用方法

### 环境准备

1. 确保已安装所需依赖：

```bash
python3 -m pip install -r requirements.txt
```

2. 设置 OpenAI API 密钥：

在运行示例代码前，请将每个文件中的 `os.environ["OPENAI_API_KEY"] = "your-api-key-here"` 替换为您的实际 API 密钥。

您也可以通过环境变量设置 API 密钥：

```bash
export OPENAI_API_KEY="your-api-key-here"
```

### 运行示例

运行各个示例文件：

```bash
python3 test.py
python3 langchain_chain_example.py
python3 langchain_agent_example.py
python3 langchain_memory_example.py
python3 langchain_rag_example.py
```

## 注意事项

- 这些示例代码需要 OpenAI API 密钥才能运行
- 运行代码会消耗 API 额度
- 某些功能（如代理和 RAG）可能需要较长的处理时间

## 扩展学习

- [LangChain 中文文档](https://python.langchain.com.cn/docs/)
- [LangChain 官方文档](https://python.langchain.com/docs/)
- [LangChain GitHub 仓库](https://github.com/langchain-ai/langchain)