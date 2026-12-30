import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

// The minimum OWASP recommends for Argon2id. See docs/adr/0005-accounts.md.
const MEMORY_KIB = 19_456;
const PASSES = 2;
const PARALLELISM = 1;
const SALT_BYTES = 16;
const HASH_BYTES = 32;

const deriveKey = promisify(argon2);

function toBase64(bytes: Buffer) {
  return bytes.toString('base64').replace(/=+$/, '');
}

/** The result carries its own settings, so they can get stronger without breaking old hashes. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const hash = await deriveKey('argon2id', {
    message: password,
    nonce: salt,
    memory: MEMORY_KIB,
    passes: PASSES,
    parallelism: PARALLELISM,
    tagLength: HASH_BYTES,
  });
  return `$argon2id$v=19$m=${MEMORY_KIB},t=${PASSES},p=${PARALLELISM}$${toBase64(salt)}$${toBase64(hash)}`;
}

const STORED_HASH =
  /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([^$]+)\$([^$]+)$/;

export async function checkPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const [, memory, passes, parallelism, salt, hash] =
    STORED_HASH.exec(storedHash) ?? [];
  if (!salt || !hash) throw new Error('The stored password hash is not valid');

  const expected = Buffer.from(hash, 'base64');
  const actual = await deriveKey('argon2id', {
    message: password,
    nonce: Buffer.from(salt, 'base64'),
    memory: Number(memory),
    passes: Number(passes),
    parallelism: Number(parallelism),
    tagLength: expected.length,
  });
  return timingSafeEqual(actual, expected);
}
