import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { API_URL, APP_DIR, DATABASE, getDatabaseUrl } from './environment.ts';

function prisma(args: string[], database: string, input?: string) {
  execFileSync('npx', ['prisma', ...args, '--config', 'prisma7.config.ts'], {
    cwd: join(APP_DIR, 'apps/api'),
    env: { ...process.env, DATABASE_URL: getDatabaseUrl(database) },
    input,
    stdio: ['pipe', 'inherit', 'inherit'],
  });
}

try {
  prisma(
    ['db', 'execute', '--stdin'],
    'postgres',
    `DROP DATABASE IF EXISTS "${DATABASE}" WITH (FORCE)`,
  );
} catch (cause) {
  throw new Error(
    'Could not reach the database. Is Docker running? Start PostgreSQL with: docker compose up -d --wait',
    { cause },
  );
}
prisma(['migrate', 'deploy'], DATABASE);

execFileSync('npm', ['run', 'build'], {
  cwd: APP_DIR,
  env: { ...process.env, API_URL },
  stdio: 'inherit',
});
