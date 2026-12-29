import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationErrorResponse } from '../validation/validation-error.response.js';

export function setupDocs(app: INestApplication): void {
  const config = new DocumentBuilder().setTitle('Retrovia API').build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config, {
      // Each name becomes a function in the web client, such as useCheckHealth.
      operationIdFactory: (_controllerKey, methodKey) => methodKey,
      extraModels: [ValidationErrorResponse],
    }),
  );
}
