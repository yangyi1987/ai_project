import { createLLM } from "@/services/llm.js";
import { bookFlight, searchFlights } from "@/tools/flight_tools.js";
import { bookHotel, searchHotels } from "@/tools/hotel_tools.js";
import { getWeather } from "@/tools/weather_tools.js";
import { webSearch } from "@/tools/web_search.js";
import type { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { createDeepAgent, type SubAgent } from "deepagents";

// --- SubAgent Definitions ---

const flightAssistant: SubAgent = {
  name: "flight_assistant",
  description:
    "Handles flight search and booking. Use for finding flights, comparing prices, and booking tickets.",
  systemPrompt: `You are a flight booking assistant. You help users search for flights and book them.
When searching, always ask for origin, destination, and date if not provided.
Present flight options clearly with price and duration.
Confirm all details before booking.`,
  tools: [searchFlights, bookFlight],
};

const hotelAssistant: SubAgent = {
  name: "hotel_assistant",
  description:
    "Handles hotel search and booking. Use for finding hotels, comparing options, and making reservations.",
  systemPrompt: `You are a hotel booking assistant. You help users search for hotels and make reservations.
When searching, always ask for city, check-in and check-out dates if not provided.
Present hotel options with star rating, price, and location.
Confirm all details before booking.`,
  tools: [searchHotels, bookHotel],
};

const plannerAssistant: SubAgent = {
  name: "planner_assistant",
  description:
    "Handles travel itinerary planning and weather information. Use for creating travel plans, checking weather, and providing local tips.",
  systemPrompt: `You are a travel itinerary planner. You create detailed travel plans including daily activities, restaurant recommendations, and local tips.
Use the weather tool to check conditions at the destination.
Provide practical advice about transportation and local customs.
Structure the itinerary clearly by day.`,
  tools: [getWeather, webSearch],
};

// --- Travel Agent Factory ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type TravelAgent = any;

export function buildTravelAgent(checkpointer: PostgresSaver): TravelAgent {
  const llm = createLLM();

  return createDeepAgent({
    model: llm,
    systemPrompt: `You are a travel supervisor. Route user requests to the appropriate specialist:
- flight_assistant: for flight search and booking
- hotel_assistant: for hotel search and booking
- planner_assistant: for travel itinerary planning and weather info

You can route to multiple agents if needed. For example, a trip planning request may need the planner first, then flight and hotel agents.
Synthesize responses from multiple agents into a coherent reply.`,
    subagents: [flightAssistant, hotelAssistant, plannerAssistant],
    checkpointer,
  });
}
