import type { Locale } from '@retrovia/shared';

// Loaded only when someone asks for a tip.
const WORD_LISTS: Record<Locale, () => Promise<{ wordlist: string[] }>> = {
  en: () => import('@scure/bip39/wordlists/english.js'),
  'pt-BR': () => import('@scure/bip39/wordlists/portuguese.js'),
};

function pickNumber(below: number) {
  return crypto.getRandomValues(new Uint32Array(1))[0]! % below;
}

/** Drawn at random, because an example everyone sees becomes a common password. */
export async function suggestPassword(locale: Locale) {
  const { wordlist } = await WORD_LISTS[locale]();
  const words = Array.from({ length: 3 }, () => {
    const word = wordlist[pickNumber(wordlist.length)]!;
    return word[0]!.toUpperCase() + word.slice(1);
  });
  return [...words, 10 + pickNumber(90)].join('-');
}
