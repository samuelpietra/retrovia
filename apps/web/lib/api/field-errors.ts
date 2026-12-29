import { ApiError } from './api-error';
import type { ValidationErrorResponse } from './generated/client';

export type FieldErrorCodes = Partial<Record<string, string>>;

/** The first error code of each field the API refused, by the field's path. */
export function getFieldErrorCodes(error: unknown): FieldErrorCodes {
  if (!isValidationError(error)) {
    return {};
  }
  const codes: FieldErrorCodes = {};
  for (const { field, code } of error.body.errors) {
    codes[field] ??= code;
  }
  return codes;
}

function isValidationError(
  error: unknown,
): error is ApiError<ValidationErrorResponse> {
  return (
    error instanceof ApiError &&
    typeof error.body === 'object' &&
    error.body !== null &&
    'errors' in error.body
  );
}
