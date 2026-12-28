import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

const app = await NestFactory.create(AppModule);
// Faz o Nest chamar onModuleDestroy no Ctrl+C, que é quando o Prisma fecha as conexões.
app.enableShutdownHooks();
await app.listen(process.env.PORT ?? 3001);
