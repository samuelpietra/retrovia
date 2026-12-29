import { useTranslations } from 'next-intl';
import { ApiError } from '@/lib/api/api-error';
import { HttpStatus } from '@/lib/api/http-status';

const textByStatus = {
  [HttpStatus.UNAUTHORIZED]: 'signedOut',
  [HttpStatus.FORBIDDEN]: 'forbidden',
  [HttpStatus.NOT_FOUND]: 'notFound',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'invalid',
  [HttpStatus.TOO_MANY_REQUESTS]: 'tooMany',
} as const;

function getTextKey(error: unknown) {
  if (!(error instanceof ApiError)) {
    return 'unreachable';
  }
  if (error.status >= HttpStatus.INTERNAL_SERVER_ERROR) {
    return 'server';
  }
  return textByStatus[error.status as keyof typeof textByStatus] ?? 'unknown';
}

export function useApiErrorText() {
  const t = useTranslations('apiErrors');
  return (error: unknown) => t(getTextKey(error));
}
