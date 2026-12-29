import { isEmail } from 'class-validator';
import { expect, test } from 'vitest';
import { signUpSchema } from '../sign-up-schema';

const PASSWORD = 'green-fox-in-the-garage';

// Without accents before the @, which the API stops accepting in #91.
const apiAccepts = (email: string) =>
  isEmail(email, { allow_utf8_local_part: false });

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
  [`${'a'.repeat(64)}@example.com`, true],
  [`${'a'.repeat(65)}@example.com`, false],
  [`ana@${'a.'.repeat(123)}com`, true],
  [`ana@${'a.'.repeat(124)}com`, false],
])('the form and the API agree on %s', (email, accepted) => {
  expect(apiAccepts(email)).toBe(accepted);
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
