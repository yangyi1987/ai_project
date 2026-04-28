import type { BaseLanguageModelInterface, LanguageModelLike } from '@langchain/core/language_models/base'
import { createSystemMessage } from './prompts/system_prompt_builder'
import { STOCK_PROMPT_TEMPLATE } from './prompts/templates'

class StockAgent {
    private llm?: BaseLanguageModelInterface;
    private maxStep?: number;
    private additionalInstructions?: string;
    private _initialized: boolean = false;
}