# 导入必要的库
from langchain.llms import OpenAI
from langchain.chat_models import ChatOpenAI
from langchain.chains import ConversationChain
from langchain.memory import ConversationBufferMemory, ConversationSummaryMemory, ConversationBufferWindowMemory
from langchain.prompts import PromptTemplate
import os

# 设置OpenAI API密钥
# 注意：在实际使用时，请替换为您的真实API密钥
os.environ["OPENAI_API_KEY"] = "your-api-key-here"


def test_buffer_memory():
    """
    测试基本的缓冲记忆功能
    :return: None
    """
    print("\n=== 测试基本的缓冲记忆功能 ===")
    
    # 初始化记忆
    memory = ConversationBufferMemory()
    
    # 添加一些对话历史
    memory.chat_memory.add_user_message("你好，我叫小明")
    memory.chat_memory.add_ai_message("你好小明，很高兴认识你！")
    
    # 获取对话历史
    print("记忆内容:")
    print(memory.load_memory_variables({}))
    
    # 创建对话链
    llm = ChatOpenAI(temperature=0)
    conversation = ConversationChain(
        llm=llm, 
        memory=memory,
        verbose=True
    )
    
    # 进行对话
    response1 = conversation.predict(input="我今年18岁")
    print(f"\n回答1: {response1}")
    
    response2 = conversation.predict(input="我叫什么名字？")
    print(f"\n回答2: {response2}")
    
    # 查看更新后的记忆
    print("\n更新后的记忆内容:")
    print(memory.load_memory_variables({}))


def test_summary_memory():
    """
    测试摘要记忆功能
    :return: None
    """
    print("\n=== 测试摘要记忆功能 ===")
    
    # 初始化摘要记忆
    memory = ConversationSummaryMemory(llm=ChatOpenAI(temperature=0))
    
    # 创建对话链
    conversation = ConversationChain(
        llm=ChatOpenAI(temperature=0),
        memory=memory,
        verbose=True
    )
    
    # 进行多轮对话
    conversation.predict(input="你好，我叫小红，我是一名大学生")
    conversation.predict(input="我正在学习计算机科学")
    conversation.predict(input="我对人工智能特别感兴趣")
    
    # 查看摘要记忆
    print("\n摘要记忆内容:")
    print(memory.load_memory_variables({}))
    
    # 测试记忆效果
    response = conversation.predict(input="你能告诉我我是谁以及我的兴趣吗？")
    print(f"\n回答: {response}")


def test_window_memory():
    """
    测试窗口记忆功能
    :return: None
    """
    print("\n=== 测试窗口记忆功能 ===")
    
    # 初始化窗口记忆（只保留最近的2轮对话）
    memory = ConversationBufferWindowMemory(k=2)
    
    # 创建对话链
    conversation = ConversationChain(
        llm=ChatOpenAI(temperature=0),
        memory=memory,
        verbose=True
    )
    
    # 进行多轮对话
    conversation.predict(input="你好，我叫小李")
    conversation.predict(input="我喜欢打篮球")
    conversation.predict(input="我今年20岁")
    conversation.predict(input="我是一名大学生")
    
    # 查看窗口记忆
    print("\n窗口记忆内容:")
    print(memory.load_memory_variables({}))
    
    # 测试记忆效果（应该只记得最近的2轮对话）
    response = conversation.predict(input="你能告诉我我之前说过什么吗？")
    print(f"\n回答: {response}")


# 主函数
def main():
    """
    主函数，运行所有测试
    :return: None
    """
    print("LangChain记忆功能示例")
    test_buffer_memory()
    test_summary_memory()
    test_window_memory()


# 运行主函数
if __name__ == "__main__":
    main()