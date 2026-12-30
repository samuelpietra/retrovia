import { ApiError } from './api-error';

/** What a failed request can throw: an answer from the API, or no answer at all. */
export type ErrorType<Body> = ApiError<Body> | Error;

export async function fetchApi<Answer>(
  path: string,
  options?: RequestInit,
): Promise<Answer> {
  const headers = new Headers(options?.headers);
  // The person may have chosen a language other than the browser's.
  headers.set('Accept-Language', document.documentElement.lang);
  const response = await fetch(`/api${path}`, { ...options, headers });
  const body = await readBody(response);
  if (!response.ok) {
    throw new ApiError(response.status, body);
  }
  return body as Answer;
}

// A 204 has no body, and a proxy in front of the API can answer in plain text.
async function readBody(response: Response): Promise<unknown> {
  const isJson = response.headers.get('Content-Type')?.includes('json');
  return isJson ? response.json() : undefined;
}
