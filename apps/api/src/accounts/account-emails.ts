import type { Locale } from '@retrovia/shared';
import en from '@retrovia/shared/messages/emails/en.json' with { type: 'json' };
import ptBR from '@retrovia/shared/messages/emails/pt-BR.json' with { type: 'json' };
import { CONFIRMATION_LINK_HOURS } from '@retrovia/shared/schemas/confirm-email';
import { requireEnv } from '../config/require-env.js';
import { writeEmail } from '../email/write-email.js';

const texts: Record<Locale, typeof en> = { en, 'pt-BR': ptBR };

function linkTo(path: string, params?: Record<string, string>) {
  const link = new URL(path, requireEnv('WEB_URL'));
  link.search = new URLSearchParams(params).toString();
  return link;
}

export function writeConfirmationEmail(
  locale: Locale,
  accountId: string,
  token: string,
) {
  const { note, ...others } = texts[locale].confirmEmail;
  return writeEmail(
    locale,
    {
      ...others,
      note: note.replace('{hours}', String(CONFIRMATION_LINK_HOURS)),
    },
    linkTo('/confirm-email', { account: accountId, token }),
  );
}

export function writeAlreadyRegisteredEmail(locale: Locale) {
  return writeEmail(
    locale,
    texts[locale].alreadyRegistered,
    linkTo('/sign-in'),
  );
}
