import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      include: ['{app,components,lib}/**/*.{ts,tsx}'],
      exclude: ['**/__fixtures__/**'],
      reporter: ['text'],
      skipFull: true,
    },
  },
});
