import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type {
  EditedServiceVisit,
  NewServiceVisit,
  ServiceVisit,
} from '@retrovia/shared/schemas/service-visit';
import type { SignedIn } from '../auth/auth.service.js';
import { CurrentSession } from '../auth/current-session.decorator.js';
import { RecordId } from '../validation/record-id.decorator.js';
import { ValidationErrorResponse } from '../validation/validation-error.response.js';
import {
  editedServiceVisitSchema,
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

  @Put(':id')
  @ApiOperation({
    summary: 'Edit a visit',
    description:
      'It replaces the whole visit, with its services, and keeps its time zone. Either everything is saved or nothing is.',
  })
  @ApiOkResponse({
    description: 'The visit, as it is now.',
    standardSchema: serviceVisitSchema,
  })
  @ApiBadRequestResponse({ description: 'The body is not valid JSON.' })
  @ApiForbiddenResponse({ description: 'The request came from another site.' })
  @ApiNotFoundResponse({
    description:
      'There is no such visit in this car, or the car belongs to someone else.',
  })
  @ApiUnprocessableEntityResponse({
    description: 'A field is missing or breaks a rule.',
    type: ValidationErrorResponse,
  })
  editServiceVisit(
    @CurrentSession() { accountId }: SignedIn,
    @RecordId('carId') carId: string,
    @RecordId('id') id: string,
    @Body({ schema: editedServiceVisitSchema }) body: EditedServiceVisit,
  ): Promise<ServiceVisit> {
    return this.serviceVisits.edit(accountId, carId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a visit',
    description: 'It takes its services along, and there is no way back.',
  })
  @ApiNoContentResponse({ description: 'The visit is gone.' })
  @ApiForbiddenResponse({ description: 'The request came from another site.' })
  @ApiNotFoundResponse({
    description:
      'There is no such visit in this car, or the car belongs to someone else.',
  })
  deleteServiceVisit(
    @CurrentSession() { accountId }: SignedIn,
    @RecordId('carId') carId: string,
    @RecordId('id') id: string,
  ): Promise<void> {
    return this.serviceVisits.delete(accountId, carId, id);
  }
}
