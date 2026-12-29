export class ApiError<Body = unknown> extends Error {
  readonly name = 'ApiError';

  constructor(
    readonly status: number,
    readonly body: Body,
  ) {
    super(`The API answered ${status}`);
  }
}
