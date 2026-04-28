# 导入必要的库
from langchain.document_loaders import TextLoader
from langchain.text_splitter import CharacterTextSplitter
from langchain.embeddings import OpenAIEmbeddings
from langchain.vectorstores import Chroma
from langchain.chains import RetrievalQA
from langchain.llms import OpenAI
import os

# 设置OpenAI API密钥
# 注意：在实际使用时，请替换为您的真实API密钥
os.environ["OPENAI_API_KEY"] = "your-api-key-here"


def create_sample_document():
    """
    创建一个示例文档用于测试
    :return: 文档文件路径
    """
    file_path = "sample_document.txt"
    content = """
人工智能（Artificial Intelligence，简称AI）是一门研究如何使计算机模拟人类智能的科学。
它包括机器学习、深度学习、自然语言处理、计算机视觉等多个领域。

机器学习是AI的一个子领域，它使计算机能够从数据中学习，而无需明确编程。
深度学习是机器学习的一个分支，它使用神经网络来模拟人脑的工作方式。

自然语言处理（NLP）使计算机能够理解、解释和生成人类语言。
计算机视觉使计算机能够从图像或视频中获取信息并理解视觉世界。

人工智能在医疗、金融、教育、交通等多个领域有广泛应用。
例如，在医疗领域，AI可以帮助诊断疾病、分析医学图像和开发新药。
在金融领域，AI可以用于欺诈检测、风险评估和算法交易。

尽管人工智能有很多优点，但也面临一些挑战，如数据隐私、算法偏见和伦理问题。
随着技术的发展，我们需要确保AI的发展是负责任的，并且对社会有益。
    """
    
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    
    return file_path


def test_document_qa():
    """
    测试基于文档的问答功能
    :return: None
    """
    print("\n=== 测试基于文档的问答功能 ===")
    
    # 创建示例文档
    file_path = create_sample_document()
    print(f"已创建示例文档: {file_path}")
    
    # 加载文档
    loader = TextLoader(file_path, encoding="utf-8")
    documents = loader.load()
    
    # 分割文档
    text_splitter = CharacterTextSplitter(chunk_size=200, chunk_overlap=0)
    texts = text_splitter.split_documents(documents)
    print(f"文档已分割为 {len(texts)} 个片段")
    
    # 创建嵌入
    embeddings = OpenAIEmbeddings()
    
    # 创建向量存储
    db = Chroma.from_documents(texts, embeddings)
    
    # 创建检索器
    retriever = db.as_retriever()
    
    # 创建QA链
    qa = RetrievalQA.from_chain_type(
        llm=OpenAI(),
        chain_type="stuff",
        retriever=retriever,
        verbose=True
    )
    
    # 提问并获取答案
    questions = [
        "什么是人工智能？",
        "机器学习和深度学习有什么区别？",
        "人工智能在医疗领域有哪些应用？",
        "人工智能面临哪些挑战？"
    ]
    
    for i, question in enumerate(questions):
        print(f"\n问题 {i+1}: {question}")
        answer = qa.run(question)
        print(f"答案: {answer}")


# 主函数
def main():
    """
    主函数，运行所有测试
    :return: None
    """
    print("LangChain检索增强生成(RAG)示例")
    test_document_qa()
    
    # 清理示例文档
    try:
        os.remove("sample_document.txt")
        print("\n示例文档已清理")
    except:
        pass


# 运行主函数
if __name__ == "__main__":
    main()