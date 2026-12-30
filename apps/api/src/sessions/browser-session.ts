import { promisify } from 'node:util';
import type { Request } from 'express';
import { SESSION_LIFETIME_MS } from './session.store.js';

/** Signs this browser in. The id is always new, so one planted before is useless. */
export async function startSession(
  request: Request,
  accountId: string,
): Promise<void> {
  await promisify<void>((done) => request.session.regenerate(done))();
  request.session.accountId = accountId;
  request.session.expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);
  await promisify<void>((done) => request.session.save(done))();
}

export async function endSession(request: Request): Promise<void> {
  await promisify<void>((done) => request.session.destroy(done))();
}
