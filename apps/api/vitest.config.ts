import { configDefaults, defineConfig } from 'vitest/config';

const DATABASE_TESTS = 'src/**/*.db.test.ts';

export default defineConfig({
  test: {
    env: {
      SMTP_URL: 'smtp://localhost:1025',
      EMAIL_FROM: 'Retrovia <no-reply@retrovia.localhost>',
      WEB_URL: 'https://retrovia.example',
      BETTER_AUTH_SECRET: 'only-for-tests-and-long-enough-to-be-accepted',
    },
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
