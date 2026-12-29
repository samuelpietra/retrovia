import { expect, test } from 'vitest';
import { ApiError } from '../api-error';
import { getFieldErrorCodes } from '../field-errors';

test('gives the first error code of each field', () => {
  const error = new ApiError(422, {
    statusCode: 422,
    error: 'Unprocessable Entity',
    message: 'Validation failed',
    errors: [
      { field: 'odometer', code: 'isInt', message: '' },
      { field: 'odometer', code: 'min', message: '' },
      { field: 'shop.city', code: 'isString', message: '' },
    ],
  });

  expect(getFieldErrorCodes(error)).toEqual({
    odometer: 'isInt',
    'shop.city': 'isString',
  });
});

test.each([
  ['malformed JSON', new ApiError(400, { statusCode: 400, message: 'Bad' })],
  ['an answer without a body', new ApiError(502, undefined)],
  ['no answer', new TypeError('Failed to fetch')],
  ['no error', null],
])('finds no field in %s', (_case, error) => {
  expect(getFieldErrorCodes(error)).toEqual({});
});
