import js from '@eslint/js';
import nextVitals from 'eslint-config-next/core-web-vitals';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import { noFixedText } from './apps/web/lint/no-fixed-text.mjs';

export default defineConfig([
  globalIgnores([
    '**/dist/',
    '**/.next/',
    '**/next-env.d.ts',
    'apps/api/src/generated/',
    'apps/web/lib/api/**/generated/',
  ]),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
  },
  {
    files: ['apps/api/{prisma7,vitest}.config.ts'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: ['**/*.{ts,tsx,mjs}'],
    ignores: ['apps/api/src/auth/**'],
    rules: {
      // Not the rule of typescript-eslint, which the web app sets again below.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '(^|/)(@?better-auth(/|$)|better-auth\\.js$)',
              message: 'Only apps/api/src/auth knows Better Auth.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/web/**'],
    extends: [nextVitals],
    settings: { next: { rootDir: 'apps/web' } },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    ignores: ['apps/web/components/ui/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(radix-ui|@radix-ui/|shadcn|vaul|sonner|cmdk)',
              message:
                'Import the restyled component from @/components/ui instead.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/web/components/ui/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex:
                '^(@/(?!lib/utils$|components/ui/)|@retrovia/|next(/|$)|\\.\\./\\.\\./)',
              message:
                'Generic components hold no business rules. Build a new component on top of this one.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/web/**/*.tsx'],
    ignores: ['apps/web/app/design/**', '**/__tests__/**'],
    rules: { 'no-restricted-syntax': noFixedText },
  },
]);
