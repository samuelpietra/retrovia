import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// O Prisma 7 não lê o .env sozinho. Em produção o arquivo não existe e a
// variável já vem do ambiente.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // `prisma generate` roda sem banco, então a falta da URL não pode ser erro aqui.
    url: process.env.DATABASE_URL ?? '',
  },
});
