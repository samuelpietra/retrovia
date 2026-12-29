// @vitest-environment node
import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { expect, test } from 'vitest';
import { noFixedText } from '../no-fixed-text.mjs';

function problemsIn(code: string) {
  return new Linter().verify(
    code,
    {
      files: ['**/*.tsx'],
      languageOptions: { parser: tseslint.parser },
      rules: { 'no-restricted-syntax': noFixedText as Linter.RuleEntry },
    },
    'screen.tsx',
  );
}

test.each([
  ['between tags', '<h1>New visit</h1>'],
  ['between tags, in Portuguese', '<h1>Óleo</h1>'],
  ['in braces', "<h1>{'New visit'}</h1>"],
  ['in a template', '<p>{`${count} visits`}</p>'],
  ['behind a condition', "<p>{saving ? 'Saving' : label}</p>"],
  ['in a label', '<Field label="Shop" />'],
  ['in a label with a condition', "<Field error={failed && 'Try again'} />"],
  ['for screen readers', '<button aria-label="Close" />'],
  ['in a prop nobody listed', '<Dialog footnote="Gone for good" />'],
  ['in the tab', "export const metadata = { title: 'History' };"],
])('refuses text %s', (_place, code) => {
  expect(problemsIn(code)).toHaveLength(1);
});

test.each([
  ['a translated text', "<h1>{t('title')}</h1>"],
  ['a translated label', "<Field label={t('shop')} />"],
  ['data', '<h1>{car.name}</h1>'],
  ['punctuation', "<p>{date}{' / '}{time}</p>"],
  ['technical props', '<Sign kind="car" className="p-2" />'],
])('accepts %s', (_kind, code) => {
  expect(problemsIn(code)).toEqual([]);
});
