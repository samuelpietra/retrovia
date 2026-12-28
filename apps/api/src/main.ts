import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { setupDocs } from './docs/setup-docs.js';

const app = await NestFactory.create(AppModule);
app.enableShutdownHooks();
setupDocs(app);
await app.listen(process.env.PORT ?? 3001);
