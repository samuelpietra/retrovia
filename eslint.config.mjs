import js from '@eslint/js';
import nextVitals from 'eslint-config-next/core-web-vitals';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import { codeRules } from './apps/web/lint/code-rules.mjs';
import { designRules } from './apps/web/lint/design-rules.mjs';
import { noFixedText } from './apps/web/lint/no-fixed-text.mjs';

function turnOn(prefix, rules) {
  return Object.fromEntries(
    Object.keys(rules).map((name) => [`${prefix}/${name}`, 'error']),
  );
}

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
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    ignores: ['**/__tests__/**'],
    plugins: { design: { rules: designRules } },
    rules: turnOn('design', designRules),
  },
  {
    files: ['apps/web/components/ui/spinner/spinner.tsx'],
    rules: { 'design/no-own-spinner': 'off' },
  },
  {
    files: ['**/*.{ts,tsx,mjs}'],
    plugins: { code: { rules: codeRules } },
    rules: { 'code/explain-disable': 'error' },
  },
  {
    files: ['**/__tests__/**'],
    ignores: ['apps/web/lint/**'],
    rules: turnOn('code', codeRules),
  },
]);
