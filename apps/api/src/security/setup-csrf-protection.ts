import type { INestApplication } from '@nestjs/common';
import { requireEnv } from '../config/require-env.js';

/** Another site can't use the session cookie to change data. */
export function setupCsrfProtection(app: INestApplication): void {
  app.enableCsrfProtection({
    trustedOrigins: [new URL(requireEnv('WEB_URL')).origin],
  });
}
