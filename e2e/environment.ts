import { resolve } from 'node:path';

export const APP_DIR =
  process.env.E2E_APP_DIR ?? resolve(import.meta.dirname, '..');

// Away from the ports and the database of `npm run dev`, so both can run at once.
export const WEB_PORT = 3100;
export const API_PORT = 3101;
export const DATABASE = 'retrovia_e2e';

export const WEB_URL = `http://localhost:${WEB_PORT}`;
export const API_URL = `http://localhost:${API_PORT}`;

// Never read from the environment, because prepare.ts drops this database.
export function getDatabaseUrl(name: string) {
  return `postgresql://retrovia:retrovia@localhost:5432/${name}`;
}
