import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CreatedServicesController } from './created-services.controller.js';
import { CreatedServicesService } from './created-services.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [CreatedServicesController],
  providers: [CreatedServicesService],
  exports: [CreatedServicesService],
})
export class CreatedServicesModule {}
