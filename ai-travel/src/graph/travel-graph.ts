import { buildTravelAgent, type TravelAgent } from "@/agents/travel-agent.js";
import { getCheckpointer } from "@/services/checkpoint.js";

export async function createTravelGraph(): Promise<TravelAgent> {
  const checkpointer = await getCheckpointer();
  return buildTravelAgent(checkpointer);
}
