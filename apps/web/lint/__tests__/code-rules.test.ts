// @vitest-environment node
import { Linter } from 'eslint';
import { expect, test } from 'vitest';
import { codeRules } from '../code-rules.mjs';

function rulesBrokenBy(code: string) {
  return new Linter()
    .verify(code, {
      // The other rules are off, so ESLint finds every comment here useless.
      linterOptions: { reportUnusedDisableDirectives: 'off' },
      plugins: { code: { rules: codeRules } },
      rules: Object.fromEntries(
        Object.keys(codeRules).map((name) => [`code/${name}`, 'error']),
      ),
    })
    .map(({ ruleId }) => ruleId?.replace('code/', ''));
}

test.each([
  ['explain-disable', '// eslint-disable-next-line no-alert\nwork();'],
  ['explain-disable', '/* eslint-disable */\nwork();'],
  ['explain-disable', '/* eslint-disable -- */\nwork();'],
  [
    'no-constant-echo',
    "import { HOURS } from './link';\nexpect(HOURS).toBe(24);",
  ],
  [
    'no-constant-echo',
    "import { locales } from './locale';\ntest('x', () => expect(locales).toEqual(['en']));",
  ],
  [
    'no-source-as-text',
    "import { readFile } from 'node:fs/promises';\nreadFile('../sign-in.tsx');",
  ],
  ['no-source-as-text', "import code from './sign-in.tsx?raw';"],
])('%s refuses %s', (rule, code) => {
  expect(rulesBrokenBy(code)).toEqual([rule]);
});

test.each([
  '// eslint-disable-next-line no-alert -- The only way to stop the print.\nwork();',
  "import { count } from './count';\nexpect(count()).toBe(2);",
  "import { count } from './count';\nconst total = count();\nexpect(total).toBe(2);",
  "import { readFile } from 'node:fs/promises';\nimport { write } from './write.js';\nreadFile('globals.css');",
])('accepts %s', (code) => {
  expect(rulesBrokenBy(code)).toEqual([]);
});
