import { isEmail } from 'class-validator';
import { expect, test } from 'vitest';
import { signUpSchema } from '../sign-up-schema';

const PASSWORD = 'green fox in the garage';

test.each([
  'ana@example.com',
  'ANA+car@mail.example.com.br',
  'josé@example.com',
  'ana@exämple.com',
  "o'neil@example.com",
  '"a b"@example.com',
])('the form accepts %s, as the API does', (email) => {
  expect(isEmail(email)).toBe(true);
  expect(signUpSchema.safeParse({ email, password: PASSWORD }).success).toBe(
    true,
  );
});

test.each(['ana', 'ana@', '@example.com', 'ana@example', 'ana@example.c'])(
  'the form refuses %s, as the API does',
  (email) => {
    expect(isEmail(email)).toBe(false);
    expect(signUpSchema.safeParse({ email, password: PASSWORD }).success).toBe(
      false,
    );
  },
);

test.each([
  ['e\u0301'.repeat(128), true],
  ['\u{1F697}'.repeat(128), true],
  ['\u{1F697}'.repeat(129), false],
  ['\u2764\ufe0f'.repeat(11), false],
  ['\u2764\ufe0f'.repeat(12), true],
])('counts the characters of a password like the API', (password, accepted) => {
  expect(
    signUpSchema.safeParse({ email: 'ana@example.com', password }).success,
  ).toBe(accepted);
});
