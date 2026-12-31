import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { HttpStatus } from '@/lib/api/http-status';
import { getQueryClient } from '@/lib/api/query-client';
import { renderWithIntl } from '@/test/render-with-intl';
import { fox } from '../../__fixtures__/cars';
import CarsLayout from '../../layout';
import NewCarPage from '../page';

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

let cars: unknown[];
let answerToAdd: () => Response | Promise<Response>;
let sent: unknown;
let timesSent: number;

beforeEach(() => {
  cars = [];
  sent = undefined;
  timesSent = 0;
  answerToAdd = () => Response.json(fox);
  router.replace.mockReset();
  router.push.mockReset();
  getQueryClient().clear();
  vi.stubGlobal('fetch', (_: string, init?: RequestInit) => {
    if (init?.method !== 'POST') return Promise.resolve(Response.json(cars));
    timesSent += 1;
    sent = JSON.parse(init.body as string);
    return Promise.resolve(answerToAdd());
  });
});
afterEach(() => vi.unstubAllGlobals());

async function open() {
  await renderWithIntl(
    <CarsLayout>
      <NewCarPage />
    </CarsLayout>,
  );
  await screen.findByRole('heading', { name: 'New car' });
}

const field = (name: string | RegExp) => screen.getByRole('textbox', { name });
const button = (name: string) => screen.getByRole('button', { name });

async function fill() {
  await userEvent.type(field('Make'), 'Volkswagen');
  await userEvent.type(field('Model'), 'Fox');
  await userEvent.type(field('Year built'), '2017');
  await userEvent.type(field(/Plate/), 'rtv1a23');
  await userEvent.type(field('Odometer'), '88104');
  await userEvent.click(screen.getByRole('radio', { name: 'Flex' }));
}

test('saves a car and goes to the list', async () => {
  await open();
  await fill();
  expect(screen.getByRole('radio', { name: '2017' })).toHaveProperty(
    'ariaChecked',
    'true',
  );
  await userEvent.click(screen.getByRole('radio', { name: '2018' }));
  screen.getByRole('heading', { name: 'Volkswagen Fox' });
  screen.getByText('2017/18');
  await userEvent.click(button('Save car'));

  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/cars'));
  expect(sent).toMatchObject({
    make: 'Volkswagen',
    model: 'Fox',
    yearBuilt: 2017,
    modelYear: 2018,
    plate: 'RTV1A23',
    odometer: { value: 88104, unit: expect.any(String) as string },
    fuel: 'flex',
  });
});

test('passing through an empty field is not a mistake', async () => {
  await open();
  await userEvent.click(field('Make'));
  await userEvent.tab();

  expect(field('Make').getAttribute('aria-invalid')).toBeNull();
});

test('the grey button shows what is missing', async () => {
  await open();
  await userEvent.click(button('Save car'));

  for (const text of ['Enter the make', 'Enter the odometer', 'Pick the fuel'])
    screen.getByText(text);
  expect(document.activeElement).toBe(field('Make'));
  expect(sent).toBeUndefined();

  await userEvent.type(field('Make'), 'Fiat');
  expect(screen.queryByText('Enter the make')).toBeNull();
});

test('has no accessibility violation axe can find, even with errors', async () => {
  await open();
  expect((await axe.run(document.body)).violations).toEqual([]);

  await userEvent.click(button('Save car'));
  expect((await axe.run(document.body)).violations).toEqual([]);
});

test('a wrong year shows up as soon as it is whole', async () => {
  await open();
  await userEvent.type(field('Year built'), '180');
  expect(screen.queryByText('Invalid year')).toBeNull();
  await userEvent.type(field('Year built'), '0');

  screen.getByText('Invalid year');
  expect(screen.queryByRole('radio', { name: '1800' })).toBeNull();
});

test('a plate needs a letter or a number', async () => {
  await open();
  await userEvent.type(field(/Plate/), '---');
  await userEvent.tab();

  screen.getByText('Invalid plate');
});

test('fixing a digit in the middle keeps the caret there', async () => {
  await open();
  const odometer = field('Odometer') as HTMLInputElement;
  await userEvent.type(odometer, '1234567');
  expect(odometer.value).toBe('1,234,567');

  // After the 3.
  await userEvent.type(odometer, '{Backspace}', {
    initialSelectionStart: 4,
    initialSelectionEnd: 4,
  });
  expect(odometer.value).toBe('124,567');
  expect(odometer.selectionStart).toBe(2);
});

test.each([
  // The caret is right after the separator, and right before it.
  ['{Backspace}', 2, '234,567'],
  ['{Delete}', 1, '134,567'],
])('%s takes a digit, not only the separator', async (key, caret, text) => {
  await open();
  const odometer = field('Odometer') as HTMLInputElement;
  await userEvent.type(odometer, '1234567');
  await userEvent.type(odometer, key, {
    initialSelectionStart: caret,
    initialSelectionEnd: caret,
  });

  expect(odometer.value).toBe(text);
});

test.each(['88104.5', '88.104,5', '88,104 km'])(
  'pasting %s leaves the tenths out',
  async (pasted) => {
    await open();
    await userEvent.click(field('Odometer'));
    await userEvent.paste(pasted);

    expect(field('Odometer')).toHaveProperty('value', '88,104');
  },
);

test('two taps in the same instant save one car', async () => {
  await open();
  await fill();
  act(() => {
    button('Save car').click();
    button('Save car').click();
  });

  await waitFor(() => expect(router.replace).toHaveBeenCalled());
  expect(timesSent).toBe(1);
});

test('while it saves, nothing can be touched', async () => {
  let answer: (response: Response) => void = () => {};
  answerToAdd = () => new Promise((resolve) => (answer = resolve));
  await open();
  await fill();
  await userEvent.click(button('Save car'));

  expect(button('Saving').ariaDisabled).toBe('true');
  expect(document.activeElement).toBe(button('Saving'));
  expect(field('Make').matches(':disabled')).toBe(true);
  expect(button('Sign out').matches(':disabled')).toBe(true);
  answer(Response.json(fox));
  await waitFor(() => expect(router.replace).toHaveBeenCalled());
});

test('an answer that did not come keeps what was typed', async () => {
  answerToAdd = () => Promise.reject(new TypeError('Failed to fetch'));
  await open();
  await fill();
  await userEvent.click(button('Save car'));

  await screen.findByText(/did not answer/);
  expect(field('Make')).toHaveProperty('value', 'Volkswagen');
  expect(router.replace).not.toHaveBeenCalled();
});

test.each([
  ['yearBuilt', 'Year built', 'Invalid year'],
  ['odometer.value', 'Odometer', 'Check this field.'],
])('what the API refuses in %s shows up there', async (path, label, text) => {
  answerToAdd = () =>
    Response.json(
      { errors: [{ field: path, code: 'custom' }] },
      { status: HttpStatus.UNPROCESSABLE_ENTITY },
    );
  await open();
  await fill();
  await userEvent.click(button('Save car'));

  await screen.findByText(text);
  expect(document.activeElement).toBe(field(label));
});

test('someone with a car can go back, and is asked before losing the text', async () => {
  cars = [fox];
  await open();
  await userEvent.click(button('Cancel'));
  expect(router.push).toHaveBeenCalledWith('/cars');
  router.push.mockReset();

  await userEvent.type(field('Make'), 'Fiat');
  await userEvent.click(button('Cancel'));
  expect(router.push).not.toHaveBeenCalled();
  await userEvent.click(
    within(screen.getByRole('alertdialog')).getByRole('button', {
      name: 'Discard',
    }),
  );
  expect(router.push).toHaveBeenCalledWith('/cars');
});

test('the browser asks before losing the text, and only then', async () => {
  const isAsked = () =>
    !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
  await open();
  expect(isAsked()).toBe(false);

  await userEvent.type(field('Make'), 'Fiat');
  expect(isAsked()).toBe(true);
  await userEvent.click(button('Clear make'));
  expect(isAsked()).toBe(false);

  await fill();
  await userEvent.click(button('Save car'));
  await waitFor(() => expect(router.replace).toHaveBeenCalled());
  expect(isAsked()).toBe(false);
});
