import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as zod from 'zod/mini';
import { ValidationErrorResponse } from '../validation/validation-error.response.js';

export function setupDocs(app: INestApplication): void {
  const config = new DocumentBuilder().setTitle('Retrovia API').build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config, {
      // Each name becomes a function in the web client, such as useCheckHealth.
      operationIdFactory: (_controllerKey, methodKey) => methodKey,
      standardSchemaConverter: (schema, { schemaType }) => {
        const { definitions, ...converted } = zod.toJSONSchema(
          schema as zod.core.$ZodType,
          { target: 'openapi-3.0', io: schemaType },
        );
        return {
          schema: converted,
          components: definitions as Record<string, object>,
        };
      },
      extraModels: [ValidationErrorResponse],
    }),
  );
}
