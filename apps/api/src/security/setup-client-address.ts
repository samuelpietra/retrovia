import type { INestApplication } from '@nestjs/common';
import type { Application } from 'express';

// The web app sends every request on, and keeps the list of addresses as it came.
// The last one was written by the platform in front of it, so nobody can fake it.
const PROXIES = 1;

/** Without this, everyone would share the address of the web app. */
export function setupClientAddress(app: INestApplication): void {
  const express = app.getHttpAdapter().getInstance() as Application;
  express.set('trust proxy', PROXIES);
}
