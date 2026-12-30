import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, type Page, test } from '@playwright/test';
import { WEB_URL } from '../environment.ts';

const ATTACKER = 'http://attacker.example';

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  return errors;
}

test('a script that is not part of Retrovia never runs', async ({ page }) => {
  const errors = collectErrors(page);
  await page.route(`${ATTACKER}/**`, (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'document.title = "stolen from another site"',
    }),
  );
  await page.route('**/sign-up', async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    await route.fulfill({
      response,
      body: html.replace(
        '</body>',
        `<script>document.title = "stolen"</script><script src="${ATTACKER}/steal.js"></script></body>`,
      ),
    });
  });

  await page.goto('/sign-up');
  await page.getByRole('textbox', { name: 'Email' }).fill('ana@example.com');

  await expect.poll(() => errors.length).toBe(2);
  expect(errors.join()).toContain('inline script');
  expect(errors.join()).toContain(`${ATTACKER}/steal.js`);
  await expect(page).toHaveTitle(/Retrovia/);
});

test('a text never runs as code', async ({ page }) => {
  await page.goto('/sign-up');

  // Playwright skips the policy for what it runs at once, but not for what waits.
  const answer = await page.evaluate(
    () =>
      new Promise((resolve) => {
        setTimeout(() => {
          try {
            resolve((0, eval)('"ran"'));
          } catch {
            resolve('blocked');
          }
        });
      }),
  );
  expect(answer).toBe('blocked');
});

test('a page sends nothing to an unknown address', async ({ page }) => {
  let received = false;
  await page.route(`${ATTACKER}/**`, (route) => {
    received = true;
    return route.fulfill({ headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  await page.goto('/sign-up');

  const answer = page.evaluate(
    (address) =>
      fetch(address)
        .then(() => 'sent')
        .catch(() => 'blocked'),
    ATTACKER,
  );

  expect(await answer).toBe('blocked');
  expect(received).toBe(false);
});

test('another site cannot show Retrovia in a frame', async ({ page }) => {
  const errors = collectErrors(page);
  // Chromium stops a made-up site from reaching localhost, so this one is real.
  const site = createServer((_request, response) => {
    response.setHeader('Content-Type', 'text/html');
    response.end(`<iframe src="${WEB_URL}/sign-up"></iframe>`);
  }).listen(0);
  const { port } = site.address() as AddressInfo;

  await page.goto(`http://localhost:${port}`);
  await expect.poll(() => errors.join()).toContain('frame-ancestors');
  await expect(
    page.frameLocator('iframe').getByRole('textbox', { name: 'Email' }),
  ).toBeHidden();

  site.close();
});
