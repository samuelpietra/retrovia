import * as zod from 'zod/mini';
import { SignUpBody } from '@/lib/api/generated/schemas';

// Zod's own rule is stricter than the API's, and would refuse josé@example.com.
const EMAIL = /\S@\S+\.\S{2,}$/;

/** The same count as the API: an accented letter or an emoji is one character. */
function joinCharacters(text: string) {
  return text.normalize('NFC').replace(/[\uFE0E\uFE0F]/g, '');
}

export function countCharacters(text: string) {
  return [...joinCharacters(text)].length;
}

export const signUpSchema = zod.object({
  email: zod.string().check(zod.regex(EMAIL)),
  password: zod.pipe(
    zod.pipe(zod.string(), zod.transform(joinCharacters)),
    SignUpBody.shape.password,
  ),
});
