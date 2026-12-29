import { configDefaults, defineConfig } from 'vitest/config';

const DATABASE_TESTS = 'src/**/*.db.test.ts';

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          exclude: [...configDefaults.exclude, DATABASE_TESTS],
        },
      },
      {
        extends: true,
        test: {
          name: 'database',
          include: [DATABASE_TESTS],
          globalSetup: 'src/__fixtures__/database/global-setup.ts',
          sequence: { shuffle: true },
        },
      },
    ],
    coverage: {
      include: ['src/**/*.ts'],
      exclude: ['src/generated/**', '**/__fixtures__/**'],
      reporter: ['text'],
      skipFull: true,
    },
  },
});
