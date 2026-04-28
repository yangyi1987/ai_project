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
      '@db': resolve(__dirname, 'src/db'),
      '@db/': resolve(__dirname, 'src/db'),
      '@core': resolve(__dirname, 'src/core'),
      '@core/': resolve(__dirname, 'src/core'),
      '@prompts': resolve(__dirname, 'src/prompts'),
      '@prompts/': resolve(__dirname, 'src/prompts'),
      '@redis': resolve(__dirname, 'src/redis'),
      '@redis/': resolve(__dirname, 'src/redis'),
      '@tools': resolve(__dirname, 'src/tools'),
      '@tools/': resolve(__dirname, 'src/tools'),
      '@types': resolve(__dirname, 'src/types'),
      '@types/': resolve(__dirname, 'src/types'),
      '@utils': resolve(__dirname, 'src/utils'),
      '@utils/': resolve(__dirname, 'src/utils'),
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
