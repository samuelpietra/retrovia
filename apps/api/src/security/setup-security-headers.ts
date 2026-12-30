import type { INestApplication } from '@nestjs/common';

export function setupSecurityHeaders(app: INestApplication): void {
  app.useSecurityHeaders({
    contentSecurityPolicy: {
      directives: {
        // It loads every file over HTTPS, so /docs opened from another device in development would be blank.
        upgradeInsecureRequests: null,
      },
    },
  });
}
