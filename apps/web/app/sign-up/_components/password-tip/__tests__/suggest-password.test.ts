import { expect, test } from 'vitest';
import { signUpSchema } from '../../sign-up-form/sign-up-schema';
import { suggestPassword } from '../suggest-password';

test.each(['en', 'pt-BR'] as const)(
  'suggests passwords the form accepts, a different one each time, in %s',
  async (locale) => {
    const passwords = await Promise.all(
      Array.from({ length: 50 }, () => suggestPassword(locale)),
    );

    for (const password of passwords) {
      expect(password).toMatch(/^([A-Z][a-z]+-){3}\d{2}$/);
      const account = { email: 'ana@example.com', password };
      expect(signUpSchema.safeParse(account).success).toBe(true);
    }
    expect(new Set(passwords).size).toBe(passwords.length);
  },
);
