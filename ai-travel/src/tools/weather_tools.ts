import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const getWeather = tool(
  async ({ city }) => {
    const conditions = ["Sunny", "Cloudy", "Partly Cloudy", "Rainy", "Clear"];
    const condition = conditions[Math.floor(Math.random() * conditions.length)];
    const temp = Math.floor(Math.random() * 20) + 15;
    return JSON.stringify({ city, condition, temperature: `${temp}°C` });
  },
  {
    name: "get_weather",
    description: "Get current weather for a city",
    schema: z.object({
      city: z.string().describe("City name"),
    }),
  }
);
