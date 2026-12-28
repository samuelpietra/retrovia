import {
  BadRequestException,
  HttpStatus,
  type ValidationError,
  ValidationPipe,
} from '@nestjs/common';

interface FieldError {
  field: string;
  code: string;
  message: string;
}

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
  whitelist: true,
  forbidNonWhitelisted: true,
  exceptionFactory: (errors) =>
    new BadRequestException({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'Bad Request',
      message: 'Validation failed',
      errors: toFieldErrors(errors),
    }),
});
