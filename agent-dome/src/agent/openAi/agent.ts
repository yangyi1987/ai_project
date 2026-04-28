import OpenAi from "openai";
import dotenv from "dotenv";
import { z } from 'zod'
import { zodResponseFormat } from 'openai/helpers/zod'
dotenv.config();

// 定义情感分析的 Zod schema
const sentimentAnalysisSchema = z.object({
  sentiment: z.enum(["positive", "negative", "neutral"]).describe("情感倾向：正面、负面或中性"),
  confidence: z.number().min(0).max(1).describe("置信度，范围 0-1"),
  emotions: z.array(z.string()).describe("检测到的情感列表"),
  keywords: z.array(z.string()).describe("关键词列表"),
  analysis: z.string().describe("详细的情感分析说明")
});

async function main() {
  const client = new OpenAi({
    apiKey: "e280e65223844dc0b272e6d6dc984333.sbLABS7DpoXBMawY",
    baseURL: "https://open.bigmodel.cn/api/paas/v4/",
  });

//   const response = await client.chat.completions.create({
//     model: "glm-4-flash",
//     messages: [{ role: "user", content: "你好" }],
//     temperature: 0.5,
//   });
//   const content = response.choices;

//   console.log(content);

  const result = await client.chat.completions.parse({
    model: "glm-4-flash",
    messages: [
        {
            "role": "system",
            "content": "你是一个情感分析专家。请分析用户输入文本的情感倾向。"
        },
        {
            "role": "user",
            "content": `请分析这句话的情感：'今天天气真好，心情很愉快！'
            {
                "sentiment": "positive/negative/neutral",
                "confidence": 0.95,
                "emotions": ["joy", "excitement"],
                "keywords": ["天气", "心情"],
                "analysis": "详细分析说明"
            }
            `
        }
    ],
    temperature: 0.5,
    response_format: zodResponseFormat(sentimentAnalysisSchema, "sentiment_analysis", {
      description: "情感分析结果，包含情感倾向、置信度、情感列表、关键词和详细分析"
    })
  })

  console.log("result", result)
  
  // 如果解析成功，可以访问 parsed 属性
  const message = result.choices[0]?.message;
  if (message?.parsed) {
    console.log("\n解析后的结果：");
    console.log("情感倾向:", message.parsed.sentiment);
    console.log("置信度:", message.parsed.confidence);
    console.log("情感列表:", message.parsed.emotions);
    console.log("关键词:", message.parsed.keywords);
    console.log("详细分析:", message.parsed.analysis);
  }
  
}

main().catch(console.error);
