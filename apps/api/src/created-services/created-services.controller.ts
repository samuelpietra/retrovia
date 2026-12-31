import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { SavedService } from '@retrovia/shared/schemas/service-visit';
import type { SignedIn } from '../auth/auth.service.js';
import { CurrentSession } from '../auth/current-session.decorator.js';
import { savedServiceSchema } from './created-service.schemas.js';
import { CreatedServicesService } from './created-services.service.js';

@ApiUnauthorizedResponse({ description: 'Nobody is signed in.' })
@Controller('created-services')
export class CreatedServicesController {
  constructor(private readonly createdServices: CreatedServicesService) {}

  @Get()
  @ApiOperation({
    summary: 'List the services that the person created',
    description:
      'Logging a visit with a new name creates one. There is no other way.',
  })
  @ApiOkResponse({
    description: 'Every service, the first one created first.',
    standardSchema: savedServiceSchema,
    isArray: true,
  })
  listCreatedServices(
    @CurrentSession() { accountId }: SignedIn,
  ): Promise<SavedService[]> {
    return this.createdServices.list(accountId);
  }
}
