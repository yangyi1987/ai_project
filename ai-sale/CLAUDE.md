# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AI Sales Assistant - A LangChain-based sales assistant application in TypeScript. The project uses multiple LLM providers (DeepSeek, OpenAI, Alibaba Tongyi) with LangGraph for agent orchestration.

## Development Commands

```bash
# Install dependencies
npm install

# Development mode (runs rag1.ts with watch)
npm run dev

# Build production
npm run build

# Run production
npm start

# Linting
npm run lint

# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## Architecture

### Directory Structure

- `src/agents/` - LangChain/LangGraph agents (main logic)
  - `agent.ts` - Agent demo using `createAgent` from langchain
  - `index.ts` - Main sales agent with REPL interface
  - `rag/` - RAG (Retrieval Augmented Generation) implementations
  - `memory/` - Memory management agents
  - `travel/` - Travel recommendation agents
- `src/chains/` - LangChain Runnable sequences
- `src/config/` - Zod-validated configuration (OpenAI, app settings)
- `src/core/` - Core utilities (sessionId generation)
- `src/prompts/` - System prompts for different agent personas
- `src/tools/` - Custom LangChain tools (product search, price calculator, customer lookup)
- `src/types/` - TypeScript interfaces (Message, AgentResponse, ToolCall, etc.)
- `src/utils/` - Logger and utilities
- `tests/` - Vitest test files

### Path Aliases

Configured in both `tsconfig.json` and `vitest.config.ts`:
- `@/*` → `src/*`
- `@agents` → `src/agents`
- `@chains` → `src/chains`
- `@config` → `src/config`
- `@core` → `src/core`
- `@prompts` → `src/prompts`
- `@tools` → `src/tools`
- `@types` → `src/types`
- `@utils` → `src/utils`

### Key Technologies

- **LangChain 0.3+** with LangGraph for agent state management
- **LLM Providers**: DeepSeek (`@langchain/deepseek`), OpenAI, Alibaba Tongyi embeddings
- **Memory**: `MemorySaver` from LangGraph for checkpointing
- **Vector Store**: `MemoryVectorStore` for RAG implementations
- **Text Splitting**: `RecursiveCharacterTextSplitter`

### Agent Pattern

Agents use the `createAgent` function from langchain with:
1. Model instance (ChatDeepSeek/ChatOpenAI)
2. Tools array
3. System prompt
4. MemorySaver checkpointer for session persistence
5. Thread ID for conversation continuity

### Configuration

Environment variables are validated via Zod in `src/config/index.ts`:
- `OPENAI_API_KEY` - Required
- `OPENAI_API_BASE_URL` - Optional
- `MODEL_NAME` - Default: "gpt-4o-mini"
- `MODEL_TEMPERATURE` - Default: 0.7
- `DEEPSEEK_API_KEY` - For DeepSeek models
- `TONGYI_API_KEY` - For Alibaba Tongyi embeddings
