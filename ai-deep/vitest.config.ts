import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@agents': resolve(__dirname, 'src/agents'),
      '@agents/': resolve(__dirname, 'src/agents'),
      '@chains': resolve(__dirname, 'src/chains'),
      '@chains/': resolve(__dirname, 'src/chains'),
      '@config': resolve(__dirname, 'src/config'),
      '@config/': resolve(__dirname, 'src/config'),
      '@core': resolve(__dirname, 'src/core'),
      '@core/': resolve(__dirname, 'src/core'),
      '@db': resolve(__dirname, 'src/db'),
      '@db/': resolve(__dirname, 'src/db'),
      '@prompts': resolve(__dirname, 'src/prompts'),
      '@prompts/': resolve(__dirname, 'src/prompts'),
      '@tools': resolve(__dirname, 'src/tools'),
      '@tools/': resolve(__dirname, 'src/tools'),
      '@types': resolve(__dirname, 'src/types'),
      '@types/': resolve(__dirname, 'src/types'),
      '@utils': resolve(__dirname, 'src/utils'),
      '@utils/': resolve(__dirname, 'src/utils'),
      '@server': resolve(__dirname, 'src/server'),
      '@server/': resolve(__dirname, 'src/server'),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
  },
});
