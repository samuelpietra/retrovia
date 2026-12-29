import Negotiator from 'negotiator';
import { defaultLocale, locales, type Locale } from '@retrovia/shared';

export const LOCALE_COOKIE = 'locale';

export function isLocale(value: unknown): value is Locale {
  return locales.some((locale) => locale === value);
}

function languageOf(tag: string) {
  return tag.split('-')[0]?.toLowerCase();
}

export function resolveLocale(
  chosen: string | undefined,
  acceptLanguage: string | null,
): Locale {
  if (isLocale(chosen)) return chosen;

  const preferred = new Negotiator({
    headers: { 'accept-language': acceptLanguage ?? '' },
  }).languages();
  for (const tag of preferred) {
    // Any Portuguese is closer to pt-BR than to English, so the region is ignored.
    const match = locales.find(
      (locale) => languageOf(locale) === languageOf(tag),
    );
    if (match) return match;
  }
  return defaultLocale;
}
