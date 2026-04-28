import { TavilySearch } from "@langchain/tavily";
import dotenv from "dotenv";
import { tool } from "langchain";
import { z } from "zod";

dotenv.config();

const searchSchema = z.object({
  query: z.string().describe("The search query."),
  maxResults: z
    .number()
    .optional()
    .default(5)
    .describe("The maximum number of results to return."),
  topic: z
    .enum(["general", "news", "finance"])
    .optional()
    .describe("The topic to search for."),
  includeRawContent: z
    .boolean()
    .optional()
    .describe("Whether to include raw content in the search results."),
});

const web_search = tool(
  async ({ query, maxResults, topic, includeRawContent }) => {
    const tavilySearch = new TavilySearch({
      maxResults,
      tavilyApiKey: process.env.TAVILY_API_KEY,
      includeRawContent,
      topic,
    });
    const result = await tavilySearch._call({ query });

    return result;
  },
  {
    name: "web_search",
    description: "Search the web for information.",
    schema: searchSchema,
  },
);

export default web_search;
