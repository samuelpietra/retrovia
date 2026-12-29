import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      include: ['{app,components,hooks,lib}/**/*.{ts,tsx}'],
      exclude: ['**/__fixtures__/**', '**/generated/**'],
      reporter: ['text'],
      skipFull: true,
    },
  },
});
