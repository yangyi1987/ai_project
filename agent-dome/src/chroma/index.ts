import { ChromaClient } from "chromadb";
import { OpenAIEmbeddingFunction } from "@chroma-core/openai";
import { DefaultEmbeddingFunction } from "@chroma-core/default-embed";

async function main() {
  const client = new ChromaClient({
    host: "localhost",
    port: 8000,
  });

  const embedder = new OpenAIEmbeddingFunction({
    apiKey: "e280e65223844dc0b272e6d6dc984333.sbLABS7DpoXBMawY",
    modelName: "embedding-3",
    apiBase: "https://open.bigmodel.cn/api/paas/v4",
    dimensions: 512,
  });

  const heartbeatTime = await client.heartbeat();
  console.log(heartbeatTime);

  // const embedding = new DefaultEmbeddingFunction()

  const embeddingList = await embedder.generate(["用户信息"]);

  console.log("embeddingList", embeddingList);

  // const collection = await client.getCollection({ name: 'my_collection', embeddingFunction: embedding })

  // console.log("collection", collection)

  // collection.add({ ids: [String(Date.now())], embeddings: [] })

  // const queryResult = await collection.query({ queryTexts: ["用户信息"], nResults: 2 })
  // console.log("queryResult", queryResult)
}

main().catch(console.error);
