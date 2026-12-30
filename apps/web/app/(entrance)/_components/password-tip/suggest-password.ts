import type { Locale } from '@retrovia/shared';

// Loaded only when someone asks for a tip.
const WORD_LISTS: Record<Locale, () => Promise<{ wordlist: string[] }>> = {
  en: () => import('@scure/bip39/wordlists/english.js'),
  'pt-BR': () => import('@scure/bip39/wordlists/portuguese.js'),
};

const WORD_BITS = 11; // Each list has 2,048 words.
const NUMBER_BITS = 6;

/** Whole bits, so every result is equally likely. A remainder would favor some. */
function drawBits(bits: number) {
  return crypto.getRandomValues(new Uint32Array(1))[0]! >>> (32 - bits);
}

/** Drawn at random, because an example everyone sees becomes a common password. */
export async function suggestPassword(locale: Locale) {
  const { wordlist } = await WORD_LISTS[locale]();
  const words = Array.from({ length: 3 }, () => {
    const word = wordlist[drawBits(WORD_BITS)]!;
    return word[0]!.toUpperCase() + word.slice(1);
  });
  return [...words, 10 + drawBits(NUMBER_BITS)].join('-');
}
