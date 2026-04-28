# 导入必要的库
from langchain.llms import OpenAI
from langchain.chat_models import ChatOpenAI
from langchain.prompts import PromptTemplate
from langchain.chains import LLMChain, SimpleSequentialChain, SequentialChain
import os

# 设置OpenAI API密钥
# 注意：在实际使用时，请替换为您的真实API密钥
os.environ["OPENAI_API_KEY"] = "your-api-key-here"


def test_simple_chain():
    """
    测试简单的LLM链
    :return: None
    """
    print("\n=== 测试简单的LLM链 ===")
    
    # 创建一个提示模板
    prompt = PromptTemplate(
        input_variables=["product"],
        template="给一个制造{product}的公司起个好名字",
    )
    
    # 创建LLM
    llm = OpenAI(temperature=0.7)
    
    # 创建链
    chain = LLMChain(llm=llm, prompt=prompt)
    
    # 运行链
    result = chain.run(product="多彩袜子")
    print(f"公司名称: {result}")


def test_sequential_chain():
    """
    测试顺序链
    :return: None
    """
    print("\n=== 测试顺序链 ===")
    
    # 第一个链：生成公司名称
    prompt1 = PromptTemplate(
        input_variables=["product"],
        template="给一个制造{product}的公司起个好名字",
    )
    chain1 = LLMChain(llm=OpenAI(temperature=0.7), prompt=prompt1)
    
    # 第二个链：为公司写一个口号
    prompt2 = PromptTemplate(
        input_variables=["company_name"],
        template="为{company_name}公司写一个朗朗上口的宣传口号",
    )
    chain2 = LLMChain(llm=OpenAI(temperature=0.7), prompt=prompt2)
    
    # 创建简单顺序链
    simple_chain = SimpleSequentialChain(chains=[chain1, chain2], verbose=True)
    
    # 运行链
    result = simple_chain.run("多彩袜子")
    print(f"最终结果: {result}")


def test_multi_input_chain():
    """
    测试多输入顺序链
    :return: None
    """
    print("\n=== 测试多输入顺序链 ===")
    
    # 第一个链：生成公司名称
    prompt1 = PromptTemplate(
        input_variables=["product"],
        template="给一个制造{product}的公司起个好名字",
    )
    chain1 = LLMChain(
        llm=OpenAI(temperature=0.7),
        prompt=prompt1,
        output_key="company_name"
    )
    
    # 第二个链：为公司写一个口号
    prompt2 = PromptTemplate(
        input_variables=["company_name", "product"],
        template="为{company_name}公司写一个关于{product}的朗朗上口的宣传口号",
    )
    chain2 = LLMChain(
        llm=OpenAI(temperature=0.7),
        prompt=prompt2,
        output_key="slogan"
    )
    
    # 第三个链：生成一个简短的广告文案
    prompt3 = PromptTemplate(
        input_variables=["company_name", "slogan", "product"],
        template="使用公司名称 {company_name} 和口号 {slogan}，为{product}写一个简短的广告文案",
    )
    chain3 = LLMChain(
        llm=OpenAI(temperature=0.7),
        prompt=prompt3,
        output_key="advertisement"
    )
    
    # 创建顺序链
    overall_chain = SequentialChain(
        chains=[chain1, chain2, chain3],
        input_variables=["product"],
        output_variables=["company_name", "slogan", "advertisement"],
        verbose=True
    )
    
    # 运行链
    result = overall_chain({"product": "多彩袜子"})
    
    # 打印结果
    print("\n最终结果:")
    print(f"公司名称: {result['company_name']}")
    print(f"宣传口号: {result['slogan']}")
    print(f"广告文案: {result['advertisement']}")


# 主函数
def main():
    """
    主函数，运行所有测试
    :return: None
    """
    print("LangChain链式调用示例")
    test_simple_chain()
    test_sequential_chain()
    test_multi_input_chain()


# 运行主函数
if __name__ == "__main__":
    main()