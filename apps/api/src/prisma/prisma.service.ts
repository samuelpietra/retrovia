import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { requireEnv } from '../config/require-env.js';
import { PrismaClient } from '../generated/prisma/client.js';

const CONNECTION_TIMEOUT_MS = 3000;

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnApplicationShutdown
{
  constructor() {
    super({
      adapter: new PrismaPg({
        connectionString: requireEnv('DATABASE_URL'),
        connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
        // In any other zone, Prisma stores the wrong instant in a timestamptz.
        // See docs/adr/0016-date-and-time-zone.md.
        options: '-c timezone=UTC',
      }),
    });
  }

  // No $connect on startup, so a restart survives a database outage.
  async onApplicationShutdown(): Promise<void> {
    await this.$disconnect();
  }
}
