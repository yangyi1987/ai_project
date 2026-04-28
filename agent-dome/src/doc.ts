import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter'
import { Document } from 'langchain/document';
import { PlaywrightWebBaseLoader  } from '@langchain/community/document_loaders/web/playwright'
import { Chroma } from '@langchain/community/vectorstores/chroma'
import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";

const docs_urls= [
    "https://lilianweng.github.io/posts/2023-06-23-agent/",
    "https://lilianweng.github.io/posts/2023-03-15-prompt-engineering/",
    "https://lilianweng.github.io/posts/2023-10-25-adv-attack-llm/",
]

// 创建文档加载器数组
const doc_loaders = docs_urls.map(url => new PlaywrightWebBaseLoader(url))

const docs_list: Document[] =( await Promise.all(doc_loaders.map(loader => loader.load()))).flat()

const text_splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 0,
})  

const docs_splits: Document[] = await text_splitter.splitDocuments(docs_list)
console.log("doc_splits", docs_splits)
const vectorStore = await Chroma.fromDocuments(docs_splits, new AlibabaTongyiEmbeddings(), {
    collectionName: "a-test-collection",
});


export const retriever = vectorStore.asRetriever({k: 4})


