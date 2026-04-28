import { JSONLoader } from 'langchain/document_loaders/fs/json'
import  path from 'node:path'
import { fileURLToPath } from 'node:url'
import {  SupportedTextSplitterLanguages } from 'langchain/text_splitter'
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter'
import { Document } from 'langchain/document';
import dotenv from 'dotenv'

dotenv.config()

const dirname = path.dirname(fileURLToPath(import.meta.url))

const filepath = path.resolve(dirname, '../../merged_boss_data.json')

const loader = new JSONLoader(filepath)
const docs = await loader.load()

const text_splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 0,
})  

const docs_splits: Document[] = await text_splitter.splitDocuments(docs)

const model = new AlibabaTongyiEmbeddings({
    apiKey: process.env.ALIBABA_API_KEY,
    modelName: 'text-embedding-v1'
})
console.log("model", model)
// const res = await model.embedQuery("10k-20k")
// console.log("res", res)

const vectorStore = await MemoryVectorStore.fromDocuments(docs_splits, model)
console.log("vectorStore", vectorStore)




