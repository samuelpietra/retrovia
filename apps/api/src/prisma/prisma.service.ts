import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error(
        'DATABASE_URL is not set. Copy apps/api/.env.example to apps/api/.env.',
      );
    }

    // O padrão do pg é esperar para sempre ao abrir uma conexão. Vale só para conexão nova,
    // não limita uma query que já começou.
    super({
      adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 3000 }),
    });
  }

  // Não há $connect na subida de propósito: a primeira query conecta. Assim a API
  // sobe mesmo com o banco fora do ar, e o /health consegue contar isso.
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
