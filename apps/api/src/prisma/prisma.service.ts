import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

const CONNECTION_TIMEOUT_MS = 3000;

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error(
        'DATABASE_URL is not set. Copy apps/api/.env.example to apps/api/.env.',
      );
    }

    super({
      adapter: new PrismaPg({
        connectionString,
        connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
      }),
    });
  }

  // No $connect on startup: if the API restarts during a database outage, it recovers on its own.
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
