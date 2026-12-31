import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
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
import type { Car, NewCar } from '@retrovia/shared/schemas/car';
import type { SignedIn } from '../auth/auth.service.js';
import { CurrentSession } from '../auth/current-session.decorator.js';
import { ValidationErrorResponse } from '../validation/validation-error.response.js';
import { carSchema, newCarSchema } from './car.schemas.js';
import { CarsService } from './cars.service.js';

@ApiUnauthorizedResponse({ description: 'Nobody is signed in.' })
@Controller('cars')
export class CarsController {
  constructor(private readonly cars: CarsService) {}

  @Post()
  @ApiOperation({ summary: 'Add a car' })
  @ApiCreatedResponse({
    description: 'The car, which now belongs to the person.',
    standardSchema: carSchema,
  })
  @ApiBadRequestResponse({ description: 'The body is not valid JSON.' })
  @ApiForbiddenResponse({ description: 'The request came from another site.' })
  @ApiUnprocessableEntityResponse({
    description: 'A field is missing or breaks a rule.',
    type: ValidationErrorResponse,
  })
  addCar(
    @CurrentSession() { accountId }: SignedIn,
    @Body({ schema: newCarSchema }) body: NewCar,
  ): Promise<Car> {
    return this.cars.add(accountId, body);
  }

  @Get()
  @ApiOperation({ summary: 'List the cars of the person' })
  @ApiOkResponse({
    description: 'Every car, the first one added first.',
    standardSchema: carSchema,
    isArray: true,
  })
  listCars(@CurrentSession() { accountId }: SignedIn): Promise<Car[]> {
    return this.cars.list(accountId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Open a car' })
  @ApiOkResponse({ description: 'The car.', standardSchema: carSchema })
  @ApiNotFoundResponse({
    description: 'There is no such car, or it belongs to someone else.',
  })
  getCar(
    @CurrentSession() { accountId }: SignedIn,
    @Param(
      'id',
      new ParseUUIDPipe({
        exceptionFactory: () => new NotFoundException(),
      }),
    )
    id: string,
  ): Promise<Car> {
    return this.cars.open(accountId, id);
  }
}
