import { afterEach, expect, test, vi } from 'vitest';
import { requireEnv } from '../require-env.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

test.each([undefined, ''])(
  'names the setting that is missing when it is %j',
  (value) => {
    vi.stubEnv('SMTP_URL', value);

    expect(() => requireEnv('SMTP_URL')).toThrow('SMTP_URL is not set');
  },
);
