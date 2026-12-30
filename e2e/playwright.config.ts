import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import {
  API_PORT,
  API_URL,
  APP_DIR,
  DATABASE,
  getDatabaseUrl,
  WEB_PORT,
  WEB_URL,
} from './environment.ts';

export default defineConfig({
  testDir: '__tests__',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: WEB_URL,
    trace: process.env.CI ? 'retain-on-failure' : 'off',
  },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: [
    {
      name: 'api',
      command: 'node dist/main.js',
      cwd: join(APP_DIR, 'apps/api'),
      env: {
        PORT: String(API_PORT),
        DATABASE_URL: getDatabaseUrl(DATABASE),
        SIGN_UP_OPEN: 'true',
        SMTP_URL: 'smtp://localhost:1025',
        EMAIL_FROM: 'Retrovia <no-reply@retrovia.localhost>',
        WEB_URL,
        BETTER_AUTH_SECRET: 'only-for-tests-and-long-enough-to-be-accepted',
      },
      url: `${API_URL}/health`,
    },
    {
      name: 'web',
      command: `npx next start --port ${WEB_PORT}`,
      cwd: join(APP_DIR, 'apps/web'),
      // Only answers 200 when the web app reaches the API, and the API the database.
      url: `${WEB_URL}/api/health`,
    },
  ],
});
