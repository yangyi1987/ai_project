import { Document } from 'langchain/document';
import { Ollama, OllamaEmbeddings } from '@langchain/ollama'
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter'
import { FaissStore } from '@langchain/community/vectorstores/faiss';
import { createStuffDocumentsChain } from 'langchain/chains/combine_documents'; 
import { createRetrievalChain } from 'langchain/chains/retrieval';
import { JSONLoader } from 'langchain/document_loaders/fs/json';
import { PromptTemplate } from '@langchain/core/prompts';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 获取当前文件所在目录路径
 * @returns {string} 当前文件所在目录的绝对路径
 */
const getCurrentDirectory = (): string => {
    const currentFilePath = fileURLToPath(import.meta.url);
    return path.dirname(currentFilePath);
}

/**
 * 初始化Ollama语言模型
 * @returns {Ollama} 配置好的Ollama实例
 */
const initializeLLM = (): Ollama => {
    return new Ollama({
        model: 'gemma3',
    });
}

/**
 * 初始化Ollama嵌入模型
 * @returns {OllamaEmbeddings} 配置好的OllamaEmbeddings实例
 */
const initializeEmbeddings = (): OllamaEmbeddings => {
    return new OllamaEmbeddings({ 
        model: 'gemma3:1b' 
    });
}

/**
 * 加载并处理JSON文档
 * @param {string} filePath - JSON文件路径
 * @returns {Promise<Document[]>} 处理后的文档列表
 */
const loadAndSplitDocuments = async (filePath: string): Promise<Document[]> => {
    const loader = new JSONLoader(filePath);
    const docs = await loader.load();
    
    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 500,
        chunkOverlap: 0,
    });
    
    return await textSplitter.splitDocuments(docs);
}

/**
 * 主函数：执行RAG（检索增强生成）流程
 */
const main = async (): Promise<void> => {
    try {
        // 初始化组件
        const llm = initializeLLM();
        const result = await llm.invoke('你好')
        console.log("res", result)
        const embeddings = initializeEmbeddings();
        
        // 构建文件路径
        const currentDir = getCurrentDirectory();
        const filePath = path.resolve(currentDir, '../src/test.json');
        console.log("filePath", filePath)
        
        // 加载和分割文档
        console.log('正在加载和处理文档...');
        const documentsList = await loadAndSplitDocuments(filePath);
        
        // 创建向量存储
        console.log('正在创建向量存储...');
        const vectorStore = await FaissStore.fromDocuments(documentsList, embeddings);
        console.log("向量存储成功")

        // 创建提示模板和文档链
        const prompt = PromptTemplate.fromTemplate('根据上下文回答问题: {input}');
        const documentChain = await createStuffDocumentsChain({ llm, prompt });
        // 创建检索器
        const retriever = vectorStore.asRetriever({ k: 4 });
        
        // 创建检索链
        const retrievalChain = await createRetrievalChain({ 
            retriever, 
            combineDocsChain: documentChain 
        });

        // 执行查询
        console.log('正在执行查询...');
        const response = await retrievalChain.invoke({ input: '你好' });
        console.log('查询结果:', response);
        
    } catch (error) {
        console.error('执行过程中发生错误:', error);
        if (error instanceof Error) {
            console.error('错误详情:', error.message);
            console.error('错误堆栈:', error.stack);
        }
    }
}

// 执行主函数
main();







