export const brand = {
  name: 'Retrovia',
  descriptor: 'Car logbook',
  tagline: 'The road so far.',
} as const;

export const locales = ['en', 'pt-BR'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';
