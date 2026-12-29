import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const LIST = join(import.meta.dirname, 'common-passwords.txt');

const commonPasswords = new Set(
  readFileSync(LIST, 'utf8').trimEnd().split('\n'),
);

/** The list is in lowercase, so `Password@123` is as common as `password@123`. */
export function isCommonPassword(password: string): boolean {
  return commonPasswords.has(password.toLowerCase());
}
