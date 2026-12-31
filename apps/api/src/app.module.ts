import { Module } from '@nestjs/common';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { AccountsModule } from './accounts/accounts.module.js';
import { AuthGuard } from './auth/auth.guard.js';
import { AuthModule } from './auth/auth.module.js';
import { CarsModule } from './cars/cars.module.js';
import { CreatedServicesModule } from './created-services/created-services.module.js';
import { HealthModule } from './health/health.module.js';
import { limitsModule } from './security/limits.js';
import { ServiceVisitsModule } from './service-visits/service-visits.module.js';
import { SessionsModule } from './sessions/sessions.module.js';
import { validationPipe } from './validation/validation.pipe.js';

@Module({
  imports: [
    AccountsModule,
    AuthModule,
    CarsModule,
    CreatedServicesModule,
    HealthModule,
    ServiceVisitsModule,
    SessionsModule,
    limitsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_PIPE, useValue: validationPipe },
  ],
})
export class AppModule {}
