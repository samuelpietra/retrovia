import { ApiError } from './api-error';
import { HttpStatus } from './http-status';

export function isSignedOut(error: unknown) {
  return error instanceof ApiError && error.status === HttpStatus.UNAUTHORIZED;
}
