import { argon2, randomBytes } from 'node:crypto';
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
    // The same accented letter can arrive as one character or as two.
    message: password.normalize('NFC'),
    nonce: salt,
    memory: MEMORY_KIB,
    passes: PASSES,
    parallelism: PARALLELISM,
    tagLength: HASH_BYTES,
  });
  return `$argon2id$v=19$m=${MEMORY_KIB},t=${PASSES},p=${PARALLELISM}$${toBase64(salt)}$${toBase64(hash)}`;
}
