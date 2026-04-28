import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@graph': resolve(__dirname, 'src/graph'),
      '@graph/': resolve(__dirname, 'src/graph'),
      '@agents': resolve(__dirname, 'src/agents'),
      '@agents/': resolve(__dirname, 'src/agents'),
      '@nodes': resolve(__dirname, 'src/nodes'),
      '@nodes/': resolve(__dirname, 'src/nodes'),
      '@config': resolve(__dirname, 'src/config'),
      '@config/': resolve(__dirname, 'src/config'),
      '@tools': resolve(__dirname, 'src/tools'),
      '@tools/': resolve(__dirname, 'src/tools'),
      '@prompts': resolve(__dirname, 'src/prompts'),
      '@prompts/': resolve(__dirname, 'src/prompts'),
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
