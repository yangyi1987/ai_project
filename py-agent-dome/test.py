# 导入必要的库
from langchain.llms import OpenAI
from langchain.chat_models import ChatOpenAI
from langchain.prompts import PromptTemplate
from langchain.prompts.chat import (
    ChatPromptTemplate,
    SystemMessagePromptTemplate,
    HumanMessagePromptTemplate,
)
from langchain.schema import HumanMessage
import os

# 设置OpenAI API密钥
# 注意：在实际使用时，请替换为您的真实API密钥
os.environ["OPENAI_API_KEY"] = "your-api-key-here"


def test_llm_basic():
    """
    测试基本的LLM功能
    :return: None
    """
    print("\n=== 测试基本的LLM功能 ===")
    
    # 初始化LLM和ChatModel
    llm = OpenAI(temperature=0)
    chat_model = ChatOpenAI(temperature=0)
    
    # 使用predict方法处理字符串输入
    text = "制造多彩袜子的公司的好名字是什么？"
    print(f"\n问题: {text}")
    
    llm_result = llm.predict(text)
    print(f"LLM回答: {llm_result}")
    
    chat_result = chat_model.predict(text)
    print(f"ChatModel回答: {chat_result}")
    
    # 使用predict_messages方法处理消息列表
    messages = [HumanMessage(content=text)]
    llm_message_result = llm.predict_messages(messages)
    print(f"\nLLM消息回答: {llm_message_result.content}")
    
    chat_message_result = chat_model.predict_messages(messages)
    print(f"ChatModel消息回答: {chat_message_result.content}")


def test_prompt_templates():
    """
    测试提示模板功能
    :return: None
    """
    print("\n=== 测试提示模板功能 ===")
    
    # 创建简单的提示模板
    prompt = PromptTemplate.from_template("给一个制造{product}的公司起个好名字")
    formatted_prompt = prompt.format(product="多彩袜子")
    print(f"\n格式化的提示: {formatted_prompt}")
    
    # 使用LLM处理格式化的提示
    llm = OpenAI(temperature=0.9)
    result = llm.predict(formatted_prompt)
    print(f"LLM回答: {result}")
    
    # 创建聊天提示模板
    template = "你是一个有用的助手，可以将{input_language}翻译成{output_language}。"
    system_message_prompt = SystemMessagePromptTemplate.from_template(template)
    human_template = "{text}"
    human_message_prompt = HumanMessagePromptTemplate.from_template(human_template)
    
    chat_prompt = ChatPromptTemplate.from_messages([system_message_prompt, human_message_prompt])
    
    # 格式化聊天提示
    chat_messages = chat_prompt.format_messages(
        input_language="英语",
        output_language="法语",
        text="我喜欢编程。"
    )
    
    print("\n聊天消息:")
    for message in chat_messages:
        print(f"- {message.type}: {message.content}")
    
    # 使用ChatModel处理格式化的聊天提示
    chat_model = ChatOpenAI()
    chat_result = chat_model.predict_messages(chat_messages)
    print(f"\nChatModel回答: {chat_result.content}")


# 主函数
def main():
    """
    主函数，运行所有测试
    :return: None
    """
    print("LangChain快速入门示例")
    test_llm_basic()
    # test_prompt_templates()


# 运行主函数
if __name__ == "__main__":
    main()