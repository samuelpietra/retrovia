import { execFileSync } from 'node:child_process';
import { createTemplateDatabase } from './databases.js';

const PROJECT_CONFIG = 'prisma7.config.ts';
const SAMPLE_CONFIG = 'src/__fixtures__/database/sample/prisma7.config.ts';

export default async function setup() {
  const databaseUrl = await createTemplateDatabase().catch((cause: unknown) => {
    throw new Error(
      'Could not prepare the test database. Is Docker running? Start PostgreSQL with: docker compose up -d --wait',
      { cause },
    );
  });

  for (const config of [PROJECT_CONFIG, SAMPLE_CONFIG]) {
    execFileSync('npx', ['prisma', 'migrate', 'deploy', '--config', config], {
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: 'pipe',
    });
  }
}
