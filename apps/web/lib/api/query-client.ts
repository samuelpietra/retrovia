import { environmentManager, QueryClient } from '@tanstack/react-query';
import { ApiError } from './api-error';
import { HttpStatus } from './http-status';

const FRESH_FOR_MS = 60_000;
const MAX_RETRIES = 3;

// Asking again doesn't fix a request the API refused, such as a 401 or a 404.
function shouldRetry(failureCount: number, error: Error) {
  const wasRefused =
    error instanceof ApiError &&
    error.status < HttpStatus.INTERNAL_SERVER_ERROR;
  return !wasRefused && failureCount < MAX_RETRIES;
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: FRESH_FOR_MS, retry: shouldRetry },
      // Offline, an action fails at once instead of waiting to be sent later.
      mutations: { networkMode: 'always' },
    },
  });
}

let browserClient: QueryClient | undefined;

export function getQueryClient() {
  // On the server, one shared client would hand a person's data to another.
  if (environmentManager.isServer()) {
    return createQueryClient();
  }
  return (browserClient ??= createQueryClient());
}
