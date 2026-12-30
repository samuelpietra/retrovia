import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { setupDocs } from './docs/setup-docs.js';
import { setupClientAddress } from './security/setup-client-address.js';
import { setupCsrfProtection } from './security/setup-csrf-protection.js';
import { setupSecurityHeaders } from './security/setup-security-headers.js';

const app = await NestFactory.create(AppModule);
setupClientAddress(app);
setupSecurityHeaders(app);
setupCsrfProtection(app);
app.enableShutdownHooks();
setupDocs(app);
await app.listen(process.env.PORT ?? 3001);
