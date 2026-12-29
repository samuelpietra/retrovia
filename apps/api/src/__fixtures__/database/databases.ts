import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';

const TEMPLATE_DATABASE = 'retrovia_test_template';

// Fixed to the local server from docker-compose.yml. These helpers drop
// databases, so they never read DATABASE_URL.
function getDatabaseUrl(name: string) {
  return `postgresql://retrovia:retrovia@localhost:5432/${name}`;
}

async function recreateDatabase(name: string, template: string) {
  const server = new PrismaClient({
    adapter: new PrismaPg({ connectionString: getDatabaseUrl('postgres') }),
  });
  try {
    await server.$executeRawUnsafe(
      `DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`,
    );
    await server.$executeRawUnsafe(
      `CREATE DATABASE "${name}" TEMPLATE "${template}"`,
    );
  } finally {
    await server.$disconnect();
  }
  return getDatabaseUrl(name);
}

export function createTemplateDatabase() {
  return recreateDatabase(TEMPLATE_DATABASE, 'template0');
}

export function createTestDatabase() {
  const worker = process.env.VITEST_POOL_ID;
  return recreateDatabase(`retrovia_test_${worker}`, TEMPLATE_DATABASE);
}
