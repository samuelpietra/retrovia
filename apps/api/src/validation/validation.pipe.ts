import {
  HttpStatus,
  UnprocessableEntityException,
  type ValidationError,
  ValidationPipe,
} from '@nestjs/common';
import type {
  FieldError,
  ValidationErrorResponse,
} from './validation-error.response.js';

function toFieldErrors(
  errors: ValidationError[],
  parentPath = '',
): FieldError[] {
  return errors.flatMap(({ property, constraints = {}, children = [] }) => {
    const field = parentPath + property;
    const ownErrors = Object.entries(constraints).map(([code, message]) => ({
      field,
      code,
      message,
    }));
    return [...ownErrors, ...toFieldErrors(children, `${field}.`)];
  });
}

export const validationPipe = new ValidationPipe({
  // Routes get the values as the DTO's transforms left them.
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
  exceptionFactory: (errors) =>
    new UnprocessableEntityException({
      statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      error: 'Unprocessable Entity',
      message: 'Validation failed',
      errors: toFieldErrors(errors),
    } satisfies ValidationErrorResponse),
});
