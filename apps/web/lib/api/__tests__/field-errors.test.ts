import { expect, test } from 'vitest';
import { ApiError } from '../api-error';
import { HttpStatus } from '../http-status';
import { getFieldErrorCodes } from '../field-errors';

test('gives the first error code of each field', () => {
  const error = new ApiError(HttpStatus.UNPROCESSABLE_ENTITY, {
    statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    error: 'Unprocessable Entity',
    message: 'Validation failed',
    errors: [
      { field: 'odometer', code: 'invalid_type', message: '' },
      { field: 'odometer', code: 'too_small', message: '' },
      { field: 'shop.city', code: 'invalid_type', message: '' },
    ],
  });

  expect(getFieldErrorCodes(error)).toEqual({
    odometer: 'invalid_type',
    'shop.city': 'invalid_type',
  });
});

test.each([
  [
    'malformed JSON',
    new ApiError(HttpStatus.BAD_REQUEST, {
      statusCode: HttpStatus.BAD_REQUEST,
      message: 'Bad',
    }),
  ],
  [
    'an answer without a body',
    new ApiError(HttpStatus.INTERNAL_SERVER_ERROR, undefined),
  ],
  ['no answer', new TypeError('Failed to fetch')],
  ['no error', null],
])('finds no field in %s', (_case, error) => {
  expect(getFieldErrorCodes(error)).toEqual({});
});
