import {
  Controller,
  Get,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiServiceUnavailableResponse,
} from '@nestjs/swagger';
import { Public } from '../auth/public.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';

class HealthResponse {
  @ApiProperty({ enum: ['ok', 'error'] })
  status!: 'ok' | 'error';

  @ApiProperty({ enum: ['up', 'down'] })
  database!: 'up' | 'down';
}

const healthy: HealthResponse = { status: 'ok', database: 'up' };
const unhealthy: HealthResponse = { status: 'error', database: 'down' };

@Public()
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Check that the API can reach its database' })
  @ApiOkResponse({
    description: 'The database answered.',
    type: HealthResponse,
    example: healthy,
  })
  @ApiServiceUnavailableResponse({
    description: 'The API is running, but the database did not answer.',
    type: HealthResponse,
    example: unhealthy,
  })
  async checkHealth(): Promise<HealthResponse> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      this.logger.error('Database check failed', error);
      throw new ServiceUnavailableException(unhealthy);
    }

    return healthy;
  }
}
