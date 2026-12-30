import { afterEach, expect, test, vi } from 'vitest';
import { fetchApi } from '../fetch-api';
import { HttpStatus } from '../http-status';

afterEach(() => vi.unstubAllGlobals());

function answerWith(response: Response) {
  const request = vi.fn<typeof fetch>().mockResolvedValue(response);
  vi.stubGlobal('fetch', request);
  return request;
}

test('asks the API through the address of the web app', async () => {
  const request = answerWith(Response.json({ name: 'Civic' }));

  expect(await fetchApi('/vehicles/1')).toEqual({ name: 'Civic' });
  expect(request.mock.calls[0]?.[0]).toBe('/api/vehicles/1');
});

test('says which language the screen is in', async () => {
  const request = answerWith(Response.json({}));
  document.documentElement.lang = 'pt-BR';

  await fetchApi('/accounts', { headers: { 'Content-Type': 'text/plain' } });
  const headers = new Headers(request.mock.calls[0]?.[1]?.headers);
  expect(Object.fromEntries(headers)).toEqual({
    'accept-language': 'pt-BR',
    'content-type': 'text/plain',
  });
});

test('accepts an answer without a body', async () => {
  answerWith(new Response(null, { status: HttpStatus.NO_CONTENT }));

  expect(await fetchApi('/session')).toBeUndefined();
});

test('throws the status and the body when the API refuses a request', async () => {
  const body = { statusCode: HttpStatus.CONFLICT, message: 'Conflict' };
  answerWith(Response.json(body, { status: HttpStatus.CONFLICT }));

  await expect(fetchApi('/vehicles')).rejects.toMatchObject({
    name: 'ApiError',
    status: HttpStatus.CONFLICT,
    body,
  });
});

test('throws the status when the failure is not in JSON', async () => {
  answerWith(
    new Response('Internal Server Error', {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
    }),
  );

  await expect(fetchApi('/vehicles')).rejects.toMatchObject({
    name: 'ApiError',
    status: HttpStatus.INTERNAL_SERVER_ERROR,
  });
});
