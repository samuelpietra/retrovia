import { defineConfig, type MutationInvalidatesConfig } from 'orval';
import { sampleInvalidations } from './lib/api/__fixtures__/sample/invalidations';
import { invalidations } from './lib/api/invalidations';
import { requireInvalidations } from './lib/api/require-invalidations';

function generateHooks(
  input: string,
  target: string,
  rules: MutationInvalidatesConfig,
) {
  return {
    input,
    output: {
      target,
      client: 'react-query',
      httpClient: 'fetch',
      formatter: 'prettier',
      override: {
        mutator: { path: './lib/api/fetch-api.ts', name: 'fetchApi' },
        fetch: { includeHttpResponseReturnType: false },
        query: { mutationInvalidates: requireInvalidations(rules) },
      },
    },
  } as const;
}

export default defineConfig({
  // Orval only warns when a rule names an operation that doesn't exist.
  failOnWarnings: true,
  hooks: generateHooks(
    '../api/openapi.json',
    './lib/api/generated/client.ts',
    invalidations,
  ),
  schemas: {
    input: '../api/openapi.json',
    output: {
      target: './lib/api/generated/schemas.ts',
      client: 'zod',
      formatter: 'prettier',
      // A fifth of the size of the full Zod in the browser.
      override: { zod: { variant: 'mini' } },
    },
  },
  sample: generateHooks(
    './lib/api/__fixtures__/sample/openapi.json',
    './lib/api/__fixtures__/sample/generated/client.ts',
    sampleInvalidations,
  ),
});
