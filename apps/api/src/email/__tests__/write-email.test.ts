import { readFile } from 'node:fs/promises';
import { expect, test } from 'vitest';
import { writeEmail } from '../write-email.js';

const stylesheet = new URL('../../../../web/app/globals.css', import.meta.url);

test.each([
  ['brand', 'sign-guide'],
  ['action', 'highlight'],
])('the %s has the %s color of the app', async (part, token) => {
  const css = await readFile(stylesheet, 'utf8');
  const color = new RegExp(`--color-${token}:[^#;]*(#\\w{6})`).exec(css)?.[1];
  const texts = { subject: '', body: '', action: '', note: '' };
  const { html } = writeEmail('en', texts, new URL('https://retrovia.example'));

  const style = new RegExp(`\\.${part} {.*?}`).exec(html)?.[0];
  expect(style).toContain(`background: ${color};`);
});
