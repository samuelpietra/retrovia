import { Module } from '@nestjs/common';
import { CarsModule } from '../cars/cars.module.js';
import { CreatedServicesModule } from '../created-services/created-services.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ServiceVisitsController } from './service-visits.controller.js';
import { ServiceVisitsService } from './service-visits.service.js';

@Module({
  imports: [CarsModule, CreatedServicesModule, PrismaModule],
  controllers: [ServiceVisitsController],
  providers: [ServiceVisitsService],
})
export class ServiceVisitsModule {}
