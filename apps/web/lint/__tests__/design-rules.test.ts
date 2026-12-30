// @vitest-environment node
import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { expect, test } from 'vitest';
import { designRules } from '../design-rules.mjs';

function rulesBrokenBy(code: string) {
  return new Linter()
    .verify(
      code,
      {
        files: ['**/*.tsx'],
        languageOptions: { parser: tseslint.parser },
        plugins: { design: { rules: designRules } },
        rules: Object.fromEntries(
          Object.keys(designRules).map((name) => [`design/${name}`, 'error']),
        ),
      },
      'screen.tsx',
    )
    .map(({ ruleId }) => ruleId?.replace('design/', ''));
}

test.each([
  ['no-raw-color', '<path fill="#b3262b" />'],
  ['no-raw-color', "<p style={{ color: 'rgb(0 0 0 / 0.5)' }} />"],
  ['no-raw-color', '<p style={{ border: `1px solid #fff` }} />'],
  ['no-transition-all', '<p className="transition-all" />'],
  ['no-transition-all', "const css = 'transition: all 1s';"],
  ['no-fixed-screen-height', '<p className="min-h-screen" />'],
  ['no-gradient', '<p className="bg-linear-to-r from-ink" />'],
  ['no-gradient', '<p className="bg-clip-text" />'],
  ['no-svg-gradient', '<linearGradient id="sky" />'],
  ['no-value-outside-scale', '<p className="flex p-[13px]" />'],
  ['no-value-outside-scale', '<p className="hover:-mt-[3px]" />'],
  ['no-value-outside-scale', '<p className="[padding:13px]" />'],
  ['no-z-index-outside-scale', '<p className="z-9999" />'],
  ['no-sparkle-icon', "import { mdiCreation } from '@mdi/js';"],
  ['no-own-spinner', '<p className="animate-spin" />'],
  ['dialog-has-title', '<DialogContent><p>{text}</p></DialogContent>'],
  ['dialog-has-title', '<AlertDialogContent />'],
  ['no-and-in-jsx', '<p>{count && <b>{count}</b>}</p>'],
  ['no-and-in-jsx', '<Field error={failed && <b>{text}</b>} />'],
])('%s refuses %s', (rule, code) => {
  expect(rulesBrokenBy(code)).toEqual([rule]);
});

test.each([
  '<p className="z-10 bg-ground p-3 transition-colors min-h-dvh" />',
  '<p className="data-[state=checked]:translate-x-5" />',
  '<p className="group-data-[state=checked]:bg-switch-on" />',
  '<DialogContent><div><DialogTitle>{text}</DialogTitle></div></DialogContent>',
  '<p>{count ? <b>{count}</b> : null}</p>',
  '<Button disabled={!valid && !saving} />',
])('accepts %s', (code) => {
  expect(rulesBrokenBy(code)).toEqual([]);
});
