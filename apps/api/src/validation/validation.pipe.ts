import {
  type ArgumentMetadata,
  HttpStatus,
  StandardSchemaValidationPipe,
  UnprocessableEntityException,
} from '@nestjs/common';
import * as zod from 'zod/mini';
import type {
  FieldError,
  ValidationErrorResponse,
} from './validation-error.response.js';

// Without a language, Zod Mini says "Invalid input" about everything.
zod.config(zod.locales.en());

function toFieldErrors(issue: zod.core.$ZodIssue): FieldError[] {
  const { path, message } = issue;
  if (issue.code === 'unrecognized_keys') {
    return issue.keys.map((key) => ({
      field: [...path, key].join('.'),
      code: issue.code,
      // Zod's own message repeats every key, so each error would be as long as the body.
      message: 'Unrecognized key',
    }));
  }
  const ownCode: unknown =
    issue.code === 'custom' ? issue.params?.code : undefined;
  const code = typeof ownCode === 'string' ? ownCode : issue.code;
  return [{ field: path.join('.'), code, message }];
}

class ValidationPipe extends StandardSchemaValidationPipe {
  override transform<T>(value: T, metadata: ArgumentMetadata) {
    // Nest would let the body through without checking it.
    if (metadata.type === 'body' && !metadata.schema) {
      throw new Error('This route needs @Body({ schema })');
    }
    return super.transform(value, metadata);
  }
}

export const validationPipe = new ValidationPipe({
  exceptionFactory: (issues) =>
    new UnprocessableEntityException({
      statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      error: 'Unprocessable Entity',
      message: 'Validation failed',
      // Every schema in the API is from Zod.
      errors: (issues as zod.core.$ZodIssue[]).flatMap(toFieldErrors),
    } satisfies ValidationErrorResponse),
});
