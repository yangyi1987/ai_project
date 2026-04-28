import type { SubAgent } from "deepagents";
import { uiAgent } from "./ui/index.js";
import { stateAgent } from "./state/index.js";
import { apiAgent } from "./api/index.js";
import { performanceAgent } from "./performance/index.js";
import { architectureAgent } from "./architecture/index.js";
import { debugAgent } from "./debug/index.js";
import { codeSynthesizerAgent } from "./codeSynthesizer/index.js";

export const subAgents: SubAgent[] = [
  uiAgent,
  stateAgent,
  apiAgent,
  performanceAgent,
  architectureAgent,
  debugAgent,
  codeSynthesizerAgent,
];

export type { SubAgent };
