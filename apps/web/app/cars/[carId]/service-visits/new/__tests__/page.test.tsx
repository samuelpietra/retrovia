import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { getQueryClient } from '@/lib/api/query-client';
import { HttpStatus } from '@/lib/api/http-status';
import { renderWithIntl } from '@/test/render-with-intl';
import { fox } from '../../../../__fixtures__/cars';
import CarsLayout from '../../../../layout';
import { oldVisit, visit } from '../../__fixtures__/visits';
import NewVisitPage from '../page';

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

let created: unknown[];
let answerToAdd: () => Response;
let sent: Record<string, unknown>[];

beforeEach(() => {
  // Only the date, so that the requests and the typing go on.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 31, 9, 5) });
  created = [{ group: 'other', name: 'Retrovisor', split: 'side' }];
  answerToAdd = () => Response.json(visit);
  sent = [];
  router.replace.mockReset();
  router.push.mockReset();
  getQueryClient().clear();
  vi.stubGlobal('scrollTo', vi.fn());
  vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      sent.push(JSON.parse(init.body as string) as (typeof sent)[number]);
      return Promise.resolve(answerToAdd());
    }
    const answer = url.includes('created-services')
      ? created
      : url.includes('service-visits')
        ? [visit, oldVisit]
        : fox;
    return Promise.resolve(Response.json(answer));
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function open(locale?: Parameters<typeof renderWithIntl>[1]) {
  const params = Promise.resolve({ carId: fox.id });
  await renderWithIntl(
    <CarsLayout>
      {await NewVisitPage({ params, searchParams: Promise.resolve({}) })}
    </CarsLayout>,
    locale,
  );
  await screen.findByRole('heading', { level: 2 });
}

const field = (name: string | RegExp) => screen.getByRole('textbox', { name });
const click = (name: string | RegExp) =>
  userEvent.click(screen.getByRole('button', { name }));
const check = (name: string) =>
  userEvent.click(screen.getByRole('checkbox', { name }));

/** The form ignores the second tap of a double tap, so time has to pass. */
async function goOn(button = 'Continue') {
  vi.setSystemTime(Date.now() + 1000);
  await click(button);
}

async function openServices() {
  await open();
  await userEvent.type(field('Odometer'), '90000');
  await goOn();
  screen.getByRole('heading', { name: 'What was done?' });
}

async function addFrom(group: string, service: string) {
  await click(group);
  await click(service);
}

const lines = () =>
  screen
    .getAllByRole('list')
    .at(-1)!
    .querySelectorAll('li')
    .values()
    .map((line) => line.textContent)
    .toArray();
const total = () => screen.getByText('Total').parentElement!.textContent;

test('sends what was said in the three steps', async () => {
  await openServices();
  await addFrom('Brakes', 'Brake discs');
  await check('Rear');
  await userEvent.type(field(/Detail/), 'Fremax{Enter}');
  await click('Add labor');
  await userEvent.type(field('Cost'), '18000{Enter}');
  await goOn();
  await userEvent.type(field(/Notes/), 'one{Enter}two');
  await goOn('Save visit');

  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/cars'));
  expect(sent).toEqual([
    {
      date: '2026-12-31',
      time: '09:05',
      timeZone: new Intl.DateTimeFormat().resolvedOptions().timeZone,
      odometer: { value: 90_000, unit: 'kilometer' },
      shop: '',
      address: '',
      notes: 'one\ntwo',
      laborCost: 180,
      items: [
        { service: 'brake_discs', positions: ['rear'], detail: 'Fremax' },
      ],
    },
  ]);
});

test('another day starts without a time, and today gets it back', async () => {
  await open();
  const date = screen.getByLabelText('Date');
  const time = () => screen.getByLabelText<HTMLInputElement>(/^Time/).value;
  expect(time()).toBe('09:05');

  await userEvent.clear(date);
  await userEvent.type(date, '2024-12-15');
  expect(time()).toBe('');
  // The reading around that day, and not the last one.
  screen.getByText('On Dec 01, 2024: 62,834 km');

  await userEvent.clear(date);
  await userEvent.type(date, '2026-12-31');
  expect(time()).toBe('09:05');
  screen.getByText('Last record: 88,104 km');
});

test('warns about a visit that looks the same, and lets it go on', async () => {
  await open('pt-BR');
  const date = screen.getByLabelText('Data');
  await userEvent.clear(date);
  await userEvent.type(date, '2026-12-22');
  await userEvent.type(field('Quilometragem'), '88104');

  screen.getByText('Já existe revisão em 22 dez 2026 aos 88.104 km');
  await goOn('Continuar');
  screen.getByRole('heading', { name: 'O que foi feito?' });
});

test('says what is missing and goes to it', async () => {
  await open();
  await click('Continue');
  await screen.findByText('Enter the odometer');
  expect(document.activeElement).toBe(field('Odometer'));

  await userEvent.type(field('Odometer'), '90000{Enter}');
  await goOn();
  await screen.findByText('Add at least one service');
  expect(sent).toEqual([]);
});

test('a recent shop fills in its address, and no shop has none', async () => {
  await open();
  await click('Oficina do Beto');
  expect(field(/Address/)).toHaveProperty('value', 'Rua dos Mecânicos, 120');

  await userEvent.clear(field(/Shop/));
  expect(screen.queryByRole('textbox', { name: /Address/ })).toBeNull();
});

test('asks for a position, and takes "I don\'t know"', async () => {
  await openServices();
  await addFrom('Tires', 'Tire replacement');
  await click('Add');
  screen.getByText('Choose where');
  await click("I don't know");

  expect(lines()).toEqual(['Tire replacementNot givenPosition not given']);
  expect(total()).toBe('TotalNot given');

  // Opening it again doesn't ask what the person already said.
  await click(/^Tire replacement/);
  await userEvent.type(field(/Cost/), '100');
  await click('Save');
  expect(lines()).toEqual(['Tire replacementR$1.00Position not given']);
});

test('the same work is refused twice, and allowed on another wheel', async () => {
  await openServices();
  await addFrom('Tires', 'Tire replacement');
  await check('Front left');
  await click('Add');

  await addFrom('Tires', 'Tire replacement');
  await click('Select wheels');
  await click('Add');
  screen.getByText('Already in the visit');
  await check('Front left');
  await click('Add');

  expect(lines()).toEqual([
    'Tire replacementNot givenFront right, rear left, and rear right',
    'Tire replacementNot givenFront left',
  ]);
});

test('a service without positions opens the one that is there', async () => {
  await openServices();
  await addFrom('Engine', 'Oil change');
  await userEvent.type(field(/Cost/), '31000{Enter}');

  await addFrom('Engine', 'Oil change');
  expect(field(/Cost/)).toHaveProperty('value', 'R$310.00');
  await userEvent.clear(field(/Cost/));
  await userEvent.type(field(/Cost/), '0{Enter}');

  expect(lines()).toEqual(['Oil changeR$0.00']);
});

test('what is taken out can come back, and never comes back twice', async () => {
  await openServices();
  await addFrom('Engine', 'Oil change');
  await userEvent.type(field(/Cost/), '31000{Enter}');
  await addFrom('Electrical', 'Battery');
  await userEvent.type(field(/Cost/), '10000{Enter}');

  await click(/^Oil change/);
  await click('Remove');
  expect(total()).toBe('TotalR$100.00');
  await click('Undo Oil change');
  expect(total()).toBe('TotalR$410.00');

  await click(/^Oil change/);
  await click('Remove');
  await addFrom('Engine', 'Oil change');
  await userEvent.type(field(/Cost/), '5000{Enter}');
  expect(lines()).toEqual(['BatteryR$100.00', 'Oil changeR$50.00']);

  // Moving on takes it out for good.
  await click(/^Battery/);
  await click('Remove');
  await goOn();
  screen.getByRole('button', { name: /^1 service/ });
  await click('Back');
  expect(lines()).toEqual(['Oil changeR$50.00']);
});

test('creates a service, and the app remembers how it splits', async () => {
  await openServices();
  await addFrom('Other', 'Create a service');
  await click('Add');
  screen.getByText('Enter the name');
  await userEvent.type(field('Service name'), 'Para-choque');
  await click('Say where it is on the car');
  await userEvent.click(screen.getByRole('radio', { name: 'Sides' }));
  await userEvent.click(screen.getByRole('radio', { name: 'Front or rear' }));
  await check('Front');
  await click('Add');

  await addFrom('Other', 'Para-choque');
  await check('Rear');
  await click('Add');
  await addFrom('Other', 'Retrovisor');
  await check('Left');
  await click('Add');

  expect(lines()).toEqual([
    'RetrovisorNot givenLeft',
    'Para-choqueNot givenRear',
    'Para-choqueNot givenFront',
  ]);
});

test('a typed name that already exists is the same service', async () => {
  await openServices();
  await addFrom('Electrical', 'Create a service');
  await userEvent.type(field('Service name'), 'battery');
  await click('Add');
  await addFrom('Other', 'Create a service');
  await userEvent.type(field('Service name'), 'RETROVISOR');
  await click('Add');
  // This one asks for a position, so its own sheet opens.
  await addFrom('Brakes', 'Create a service');
  await userEvent.type(field('Service name'), 'Brake pads');
  await userEvent.type(field(/Detail/), 'Cobreq');
  await click('Add');
  screen.getByRole('dialog', { name: 'Brake pads' });
  await check('Front');
  await click('Add');

  expect(lines()).toEqual([
    'Brake padsNot givenFrontCobreq',
    'RetrovisorNot given',
    'BatteryNot given',
  ]);
});

test('the search comes back with its text, and creates what is missing', async () => {
  await openServices();
  await click('Search services');
  await userEvent.type(field('Search services'), 'rack');
  await click(/^Steering rack/);
  await click('Back');
  expect(field('Search services')).toHaveProperty('value', 'rack');

  await userEvent.clear(field('Search services'));
  await userEvent.type(field('Search services'), 'sunroof');
  screen.getByText('No services found');
  await click('Other');
  expect(field('Service name')).toHaveProperty('value', 'Sunroof');
  await userEvent.keyboard('{Escape}');
  expect(field('Search services')).toHaveProperty('value', 'sunroof');
});

test('a line of the summary opens its step and comes back', async () => {
  await openServices();
  await addFrom('Engine', 'Oil change');
  await click('Add');
  await goOn();
  await click(/90,000 km/);
  await userEvent.clear(field('Odometer'));
  await userEvent.type(field('Odometer'), '91000');
  await goOn('Done');

  screen.getByRole('heading', { name: 'Summary' });
  screen.getByText('91,000 km');
});

test('the second tap of a double tap does nothing', async () => {
  await openServices();
  await click('Continue');
  expect(screen.queryByText('Add at least one service')).toBeNull();
});

test.each([
  ['an odometer', 'odometer.value', 'When and where'],
  ['a service', 'items.0.positions', 'What was done?'],
])('when the API refuses %s, its step opens', async (_, path, title) => {
  answerToAdd = () =>
    Response.json(
      { errors: [{ field: path, code: 'new_rule', message: '' }] },
      { status: HttpStatus.UNPROCESSABLE_ENTITY },
    );
  await openServices();
  await addFrom('Engine', 'Oil change');
  await click('Add');
  await goOn();
  await goOn('Save visit');

  await screen.findByRole('heading', { name: title });
  expect(router.replace).not.toHaveBeenCalled();
});

test('a request that fails keeps everything, to try again', async () => {
  answerToAdd = () => new Response(null, { status: 503 });
  await openServices();
  await addFrom('Engine', 'Oil change');
  await click('Add');
  await goOn();
  await goOn('Save visit');
  await screen.findByText('Something went wrong. Try again in a few minutes.');

  answerToAdd = () => Response.json(visit);
  await goOn('Save visit');
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/cars'));
  expect(sent).toHaveLength(2);
});

test('cancels at once when empty, and asks when not', async () => {
  await open();
  await click('Cancel');
  expect(router.push).toHaveBeenCalledWith('/cars');

  router.push.mockReset();
  await userEvent.type(field('Odometer'), '1');
  await click('Cancel');
  const question = within(screen.getByRole('alertdialog'));
  expect(router.push).not.toHaveBeenCalled();
  await userEvent.click(question.getByRole('button', { name: 'Discard' }));
  expect(router.push).toHaveBeenCalledWith('/cars');
});

test('has no accessibility violation axe can find', async () => {
  const check = async () =>
    expect((await axe.run(document.body)).violations).toEqual([]);
  await openServices();
  await addFrom('Tires', 'Tire replacement');
  await click('Add');
  await check();
  await click("I don't know");
  await click('Search services');
  await check();
  await click('Cancel');
  await check();
  await goOn();
  await check();
});
