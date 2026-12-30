import { argon2Sync } from 'node:crypto';
import { expect, test } from 'vitest';
import { checkPassword, hashPassword } from '../hash-password.js';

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

test('checks a password against its hash', async () => {
  const stored = await hashPassword(password);

  expect(await checkPassword(password, stored)).toBe(true);
  expect(await checkPassword('pe na estrada ja', stored)).toBe(false);
});

test('still checks a hash made with other settings', async () => {
  const hash = argon2Sync('argon2id', {
    message: password,
    nonce: Buffer.alloc(16),
    memory: 8192,
    passes: 3,
    parallelism: 1,
    tagLength: 32,
  });
  const stored = `$argon2id$v=19$m=8192,t=3,p=1$${Buffer.alloc(16).toString('base64')}$${hash.toString('base64')}`;

  expect(await checkPassword(password, stored)).toBe(true);
});

test('fails out loud when the stored hash is broken', async () => {
  await expect(checkPassword(password, 'broken')).rejects.toThrow('not valid');
});
