import { Injectable } from '@nestjs/common';
import type { Locale } from '@retrovia/shared';
import en from '@retrovia/shared/messages/emails/en.json' with { type: 'json' };
import ptBR from '@retrovia/shared/messages/emails/pt-BR.json' with { type: 'json' };
import { CONFIRMATION_LINK_HOURS } from '@retrovia/shared/schemas/confirm-email';
import { requireEnv } from '../config/require-env.js';
import type { Email } from '../email/email.service.js';
import { writeEmail } from '../email/write-email.js';

const texts: Record<Locale, typeof en> = { en, 'pt-BR': ptBR };

@Injectable()
export class AccountEmails {
  private readonly signInPage = new URL('/sign-in', requireEnv('WEB_URL'));
  private readonly confirmPage = new URL('/confirm-email', this.signInPage);

  writeConfirmation(locale: Locale, accountId: string, token: string): Email {
    const { note, ...others } = texts[locale].confirmEmail;
    const link = new URL(this.confirmPage);
    link.search = new URLSearchParams({ account: accountId, token }).toString();
    return writeEmail(
      locale,
      {
        ...others,
        note: note.replace('{hours}', String(CONFIRMATION_LINK_HOURS)),
      },
      link,
    );
  }

  writeAlreadyRegistered(locale: Locale): Email {
    return writeEmail(locale, texts[locale].alreadyRegistered, this.signInPage);
  }
}
