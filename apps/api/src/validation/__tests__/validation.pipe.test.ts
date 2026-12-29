import {
  Body,
  Controller,
  HttpStatus,
  type INestApplication,
  Post,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Type } from 'class-transformer';
import { IsInt, IsString, ValidateNested } from 'class-validator';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { AppModule } from '../../app.module.js';
import { Public } from '../../auth/public.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';

class ShopDto {
  @IsString()
  city!: string;
}

class SampleDto {
  @IsInt()
  odometer!: number;

  @ValidateNested()
  @Type(() => ShopDto)
  shop!: ShopDto;
}

@Public()
@Controller('sample')
class SampleController {
  @Post()
  create(@Body() body: SampleDto) {
    return body;
  }
}

let app: INestApplication;

beforeEach(async () => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [SampleController],
  })
    .overrideProvider(PrismaService)
    .useValue({})
    .compile();

  app = module.createNestApplication({ logger: false });
  await app.listen(0);
});

afterEach(async () => {
  await app.close();
});

function postSample(body: unknown) {
  return postJson(JSON.stringify(body));
}

async function postJson(body: string) {
  const response = await fetch(`${await app.getUrl()}/sample`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });
  return { status: response.status, body: (await response.json()) as unknown };
}

test('accepts valid data', async () => {
  const sample = { odometer: 42000, shop: { city: 'Curitiba' } };

  expect(await postSample(sample)).toEqual({
    status: HttpStatus.CREATED,
    body: sample,
  });
});

test('answers 422 with the field and its error code when a type is wrong', async () => {
  const sample = { odometer: 'a lot', shop: { city: 'Curitiba' } };

  expect(await postSample(sample)).toEqual({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    body: {
      statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      error: 'Unprocessable Entity',
      message: 'Validation failed',
      errors: [
        {
          field: 'odometer',
          code: 'isInt',
          message: 'odometer must be an integer number',
        },
      ],
    },
  });
});

test('answers 400 without fields when the JSON is malformed', async () => {
  const { status, body } = await postJson('{"odometer":');

  expect(status).toBe(HttpStatus.BAD_REQUEST);
  expect(body).not.toHaveProperty('errors');
});

test('points to a nested field by its full path', async () => {
  const sample = { odometer: 42000, shop: { city: 7 } };

  expect(await postSample(sample)).toMatchObject({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    body: { errors: [{ field: 'shop.city', code: 'isString' }] },
  });
});

test('refuses a field the endpoint does not know', async () => {
  const sample = { odometer: 42000, shop: { city: 'Curitiba' }, isAdmin: true };

  expect(await postSample(sample)).toMatchObject({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    body: { errors: [{ field: 'isAdmin', code: 'whitelistValidation' }] },
  });
});
