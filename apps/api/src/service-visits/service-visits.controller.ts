import { Body, Controller, Get, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type {
  NewServiceVisit,
  ServiceVisit,
} from '@retrovia/shared/schemas/service-visit';
import type { SignedIn } from '../auth/auth.service.js';
import { CurrentSession } from '../auth/current-session.decorator.js';
import { RecordId } from '../validation/record-id.decorator.js';
import { ValidationErrorResponse } from '../validation/validation-error.response.js';
import {
  newServiceVisitSchema,
  serviceVisitSchema,
} from './service-visit.schemas.js';
import { ServiceVisitsService } from './service-visits.service.js';

@ApiUnauthorizedResponse({ description: 'Nobody is signed in.' })
@Controller('cars/:carId/service-visits')
export class ServiceVisitsController {
  constructor(private readonly serviceVisits: ServiceVisitsService) {}

  @Post()
  @ApiOperation({
    summary: 'Log a visit to the shop',
    description:
      'It also saves the services that the person created in it. Either everything is saved or nothing is.',
  })
  @ApiCreatedResponse({
    description: 'The visit.',
    standardSchema: serviceVisitSchema,
  })
  @ApiBadRequestResponse({ description: 'The body is not valid JSON.' })
  @ApiForbiddenResponse({ description: 'The request came from another site.' })
  @ApiNotFoundResponse({
    description: 'There is no such car, or it belongs to someone else.',
  })
  @ApiUnprocessableEntityResponse({
    description: 'A field is missing or breaks a rule.',
    type: ValidationErrorResponse,
  })
  addServiceVisit(
    @CurrentSession() { accountId }: SignedIn,
    @RecordId('carId') carId: string,
    @Body({ schema: newServiceVisitSchema }) body: NewServiceVisit,
  ): Promise<ServiceVisit> {
    return this.serviceVisits.add(accountId, carId, body);
  }

  @Get()
  @ApiOperation({ summary: 'List the visits of a car' })
  @ApiOkResponse({
    description:
      'Every visit, the newest day first. On the same day, the highest odometer first.',
    standardSchema: serviceVisitSchema,
    isArray: true,
  })
  @ApiNotFoundResponse({
    description: 'There is no such car, or it belongs to someone else.',
  })
  listServiceVisits(
    @CurrentSession() { accountId }: SignedIn,
    @RecordId('carId') carId: string,
  ): Promise<ServiceVisit[]> {
    return this.serviceVisits.list(accountId, carId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Open a visit' })
  @ApiOkResponse({
    description: 'The visit.',
    standardSchema: serviceVisitSchema,
  })
  @ApiNotFoundResponse({
    description:
      'There is no such visit in this car, or the car belongs to someone else.',
  })
  getServiceVisit(
    @CurrentSession() { accountId }: SignedIn,
    @RecordId('carId') carId: string,
    @RecordId('id') id: string,
  ): Promise<ServiceVisit> {
    return this.serviceVisits.open(accountId, carId, id);
  }
}
