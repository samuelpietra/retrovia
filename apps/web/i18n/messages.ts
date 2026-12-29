import type { Locale } from '@retrovia/shared';
import type en from '@retrovia/shared/messages/en.json';

export type Messages = typeof en;

export const loadMessages: Record<Locale, () => Promise<Messages>> = {
  en: async () => (await import('@retrovia/shared/messages/en.json')).default,
  'pt-BR': async () =>
    (await import('@retrovia/shared/messages/pt-BR.json')).default,
};
