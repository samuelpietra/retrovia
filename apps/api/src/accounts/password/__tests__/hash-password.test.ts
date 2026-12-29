import { argon2Sync } from 'node:crypto';
import { expect, test } from 'vitest';
import { hashPassword } from '../hash-password.js';

const password = 'pé na estrada já';

function matches(candidate: string, stored: string) {
  const [, algorithm, , , salt = '', hash = ''] = stored.split('$');
  expect(algorithm).toBe('argon2id');
  const tag = argon2Sync('argon2id', {
    message: candidate,
    nonce: Buffer.from(salt, 'base64'),
    memory: 19_456,
    passes: 2,
    parallelism: 1,
    tagLength: 32,
  });
  return tag.equals(Buffer.from(hash, 'base64'));
}

test('only the same password produces the stored hash', async () => {
  const stored = await hashPassword(password);

  expect(matches(password, stored)).toBe(true);
  expect(matches('pe na estrada ja', stored)).toBe(false);
});

test('stores the settings next to the hash', async () => {
  expect(await hashPassword(password)).toMatch(
    /^\$argon2id\$v=19\$m=19456,t=2,p=1\$[\w+/]{22}\$[\w+/]{43}$/,
  );
});

test('two accounts with the same password get different hashes', async () => {
  expect(await hashPassword(password)).not.toBe(await hashPassword(password));
});

test('an accent typed as two characters is the same password', async () => {
  const stored = await hashPassword(password.normalize('NFD'));

  expect(matches(password.normalize('NFC'), stored)).toBe(true);
});
