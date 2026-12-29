import { useTranslations } from 'next-intl';
import { ApiError } from '@/lib/api/api-error';
import { getFieldErrorCodes } from '@/lib/api/field-errors';

const textByStatus = {
  401: 'signedOut',
  403: 'forbidden',
  404: 'notFound',
  429: 'tooMany',
} as const;

function getTextKey(error: unknown) {
  if (!(error instanceof ApiError)) {
    return 'unreachable';
  }
  if (error.status >= 500) {
    return 'server';
  }
  if (Object.keys(getFieldErrorCodes(error)).length > 0) {
    return 'invalid';
  }
  return textByStatus[error.status as keyof typeof textByStatus] ?? 'unknown';
}

export function useApiErrorText() {
  const t = useTranslations('apiErrors');
  return (error: unknown) => t(getTextKey(error));
}
