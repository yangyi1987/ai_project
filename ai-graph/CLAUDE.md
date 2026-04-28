# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AI Graph Application - A LangGraph-based application in TypeScript. The project uses LangGraph for building stateful, multi-actor applications with LLMs.

## Development Commands

```bash
# Install dependencies
npm install

# Development mode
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

- `src/graph/` - LangGraph graph definitions (StateGraph, workflow orchestration)
- `src/agents/` - Agent implementations using LangGraph
- `src/nodes/` - Graph node functions
- `src/config/` - Zod-validated configuration
- `src/prompts/` - System prompts for different agent personas
- `src/tools/` - Custom tools for agents
- `src/types/` - TypeScript interfaces and LangGraph state annotations
- `src/utils/` - Logger and utilities
- `tests/` - Vitest test files

### Path Aliases

Configured in both `tsconfig.json` and `vitest.config.ts`:
- `@/*` → `src/*`
- `@graph` → `src/graph`
- `@agents` → `src/agents`
- `@nodes` → `src/nodes`
- `@config` → `src/config`
- `@tools` → `src/tools`
- `@prompts` → `src/prompts`
- `@types` → `src/types`
- `@utils` → `src/utils`

### Key Technologies

- **LangGraph** (`@langchain/langgraph`) for stateful graph-based agent orchestration
- **LangChain Core** (`@langchain/core`) for base abstractions
- **OpenAI** (`@langchain/openai`) for LLM provider
- **Zod** for configuration validation
