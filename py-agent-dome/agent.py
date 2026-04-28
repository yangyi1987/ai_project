"""
    agenet 测试
"""

from openai import OpenAI
from dotenv import load_dotenv
load_dotenv()


def get_boo_data():
    """
    获取boss数据
    :return: None
    """
    print('获取数据')

def test_llm_basic():
    """
    测试基础的LLM功能
    :return: None
    """
    client = OpenAI(api_key="sk-oxoidvswprfuwphnggeqafqupfotlycnfjenmdxyrdfqsorw", base_url="https://api.siliconflow.cn/v1")


    response = client.chat.completions.create(
        # model='Pro/deepseek-ai/DeepSeek-R1',
        model='deepseek-ai/DeepSeek-V3.1',
        # model="Qwen/Qwen2.5-72B-Instruct",
        messages=[
            {
                "role": "system",
                "content": "你是一个资深的软件工程师"
            },
            {'role': 'user', 
            'content': "浏览器中的缓存机制是什么"}
        ],
        stream=True,
    )

    for chunk in response:
        if not chunk.choices:
            continue
        if chunk.choices[0].delta.content:
            print(chunk.choices[0].delta.content, end="", flush=True)
        if chunk.choices[0].delta.reasoning_content:
            print(chunk.choices[0].delta.reasoning_content, end="", flush=True)

def main():
    """
    主函数，运行所有测试
    :return: None
    """
    print("LangChain快速入门示例")
    test_llm_basic()
    print("测试完成")

# 运行主函数
if __name__ == "__main__":
    main()