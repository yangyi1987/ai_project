# 导入必要的库
from langchain.agents import load_tools, initialize_agent, AgentType
from langchain.llms import OpenAI
from langchain.chat_models import ChatOpenAI
from langchain.memory import ConversationBufferMemory
import os

# 设置OpenAI API密钥
# 注意：在实际使用时，请替换为您的真实API密钥
os.environ["OPENAI_API_KEY"] = "your-api-key-here"

def test_basic_agent():
    """
    测试基本的代理功能
    :return: None
    """
    print("\n=== 测试基本的代理功能 ===")
    
    # 初始化LLM
    llm = OpenAI(temperature=0)
    
    # 加载工具
    tools = load_tools(["llm-math"], llm=llm)
    
    # 初始化代理
    agent = initialize_agent(
        tools, 
        llm, 
        agent=AgentType.ZERO_SHOT_REACT_DESCRIPTION,
        verbose=True
    )
    
    # 运行代理
    result = agent.run("如果一双袜子的成本是25元，利润率是40%，那么销售价格是多少？")
    print(f"\n计算结果: {result}")


def test_agent_with_memory():
    """
    测试带有记忆的代理功能
    :return: None
    """
    print("\n=== 测试带有记忆的代理功能 ===")
    
    # 初始化LLM
    llm = ChatOpenAI(temperature=0)
    
    # 初始化记忆
    memory = ConversationBufferMemory(memory_key="chat_history")
    
    # 加载工具
    tools = load_tools(["llm-math"], llm=llm)
    
    # 初始化代理
    agent = initialize_agent(
        tools, 
        llm, 
        agent=AgentType.CHAT_CONVERSATIONAL_REACT_DESCRIPTION,
        verbose=True,
        memory=memory
    )
    
    # 运行代理 - 第一个问题
    result1 = agent.run("我的名字是小明")
    print(f"\n回答1: {result1}")
    
    # 运行代理 - 第二个问题（测试记忆功能）
    result2 = agent.run("我的名字是什么？")
    print(f"\n回答2: {result2}")
    
    # 运行代理 - 第三个问题（测试工具使用）
    result3 = agent.run("如果我买了5双袜子，每双35元，一共花了多少钱？")
    print(f"\n回答3: {result3}")


# 主函数
def main():
    """
    主函数，运行所有测试
    :return: None
    """
    print("LangChain代理示例")
    test_basic_agent()
    test_agent_with_memory()


# 运行主函数
if __name__ == "__main__":
    main()