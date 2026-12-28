import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { HealthModule } from './health/health.module.js';
import { validationPipe } from './validation/validation.pipe.js';

@Module({
  imports: [HealthModule],
  providers: [{ provide: APP_PIPE, useValue: validationPipe }],
})
export class AppModule {}
