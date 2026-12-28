import {
  Controller,
  Get,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

interface HealthResponse {
  status: 'ok' | 'error';
  database: 'up' | 'down';
}

@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check(): Promise<HealthResponse> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      // O motivo fica no log. A resposta é pública e não deve expor host nem usuário do banco.
      this.logger.error('Database check failed', error);
      const body: HealthResponse = { status: 'error', database: 'down' };
      throw new ServiceUnavailableException(body);
    }

    return { status: 'ok', database: 'up' };
  }
}
