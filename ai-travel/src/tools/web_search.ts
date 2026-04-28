import { tool } from "@langchain/core/tools";
import { TavilySearch } from "@langchain/tavily";
import { z } from "zod";

export const webSearch = tool(
  async ({ query, maxResults, topic, includeRawContent }) => {
    const tavilySearch = new TavilySearch({
      maxResults,
      tavilyApiKey: process.env.TAVILY_API_KEY,
      includeRawContent,
      topic,
    });
    const result = await tavilySearch.invoke({ query });
    return result;
  },
  {
    name: "web_search",
    description: "Search the web for information using Tavily search engine.",
    schema: z.object({
      query: z.string().describe("The search query"),
      maxResults: z
        .number()
        .optional()
        .default(5)
        .describe("Maximum number of results to return"),
      topic: z
        .enum(["general", "news", "finance"])
        .optional()
        .describe("The topic category for the search"),
      includeRawContent: z
        .boolean()
        .optional()
        .describe("Whether to include raw content in results"),
    }),
  }
);
