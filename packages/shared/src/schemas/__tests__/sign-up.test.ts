import { expect, test } from 'vitest';
import { signUpSchema } from '../sign-up.js';

const PASSWORD = 'green-fox-in-the-garage';

test.each([
  ['ana@example.com', true],
  ['ANA+car@mail.example.com.br', true],
  ["o'neil@example.com", true],
  ['jose@xn--exmple-cua.com', true],
  ['josé@example.com', false],
  ['ana@', false],
  ['@example.com', false],
  ['ana@example', false],
  ['ana@example.c', false],
  [`${'a'.repeat(8)}@${'mail.'.repeat(48)}a.com`, true],
  [`${'a'.repeat(9)}@${'mail.'.repeat(48)}a.com`, false],
])('the email %s passes: %s', (email, accepted) => {
  expect(signUpSchema.safeParse({ email, password: PASSWORD }).success).toBe(
    accepted,
  );
});

test.each([
  ['Aa1!~'.repeat(3), true],
  ['a'.repeat(12), true],
  ['a'.repeat(11), false],
  ['a'.repeat(128), true],
  ['a'.repeat(129), false],
  [`${PASSWORD} `, false],
  ['maçã-na-estrada', false],
  ['\u{1F697}'.repeat(12), false],
])('the password "%s" passes: %s', (password, accepted) => {
  expect(
    signUpSchema.safeParse({ email: 'ana@example.com', password }).success,
  ).toBe(accepted);
});

test('an email is the same in any case', () => {
  const account = { email: 'Ana@Example.COM', password: PASSWORD };

  expect(signUpSchema.parse(account).email).toBe('ana@example.com');
});
