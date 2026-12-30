import { Injectable } from '@nestjs/common';
import type { Locale } from '@retrovia/shared';
import en from '@retrovia/shared/messages/emails/en.json' with { type: 'json' };
import ptBR from '@retrovia/shared/messages/emails/pt-BR.json' with { type: 'json' };
import { CONFIRMATION_LINK_HOURS } from '@retrovia/shared/schemas/confirm-email';
import { PASSWORD_LINK_MINUTES } from '@retrovia/shared/schemas/new-password';
import { requireEnv } from '../config/require-env.js';
import type { Email } from '../email/email.service.js';
import { writeEmail } from '../email/write-email.js';

const texts: Record<Locale, typeof en> = { en, 'pt-BR': ptBR };

function addToken(page: URL, token: string) {
  const link = new URL(page);
  link.search = new URLSearchParams({ token }).toString();
  return link;
}

@Injectable()
export class AccountEmails {
  private readonly signInPage = new URL('/sign-in', requireEnv('WEB_URL'));
  private readonly confirmPage = new URL('/confirm-email', this.signInPage);
  private readonly newPasswordPage = new URL('/new-password', this.signInPage);

  private readonly forgotPasswordPage = new URL(
    '/forgot-password',
    this.signInPage,
  );

  writeConfirmation(locale: Locale, token: string): Email {
    const { note, ...others } = texts[locale].confirmEmail;
    return writeEmail(
      locale,
      {
        ...others,
        note: note.replace('{hours}', String(CONFIRMATION_LINK_HOURS)),
      },
      addToken(this.confirmPage, token),
    );
  }

  writeNewPassword(locale: Locale, token: string): Email {
    const { note, ...others } = texts[locale].newPassword;
    return writeEmail(
      locale,
      {
        ...others,
        note: note.replace('{minutes}', String(PASSWORD_LINK_MINUTES)),
      },
      addToken(this.newPasswordPage, token),
    );
  }

  /** The button leads someone who didn't do it to take the account back. */
  writePasswordChanged(locale: Locale): Email {
    return writeEmail(
      locale,
      texts[locale].passwordChanged,
      this.forgotPasswordPage,
    );
  }

  writeAlreadyRegistered(locale: Locale): Email {
    return writeEmail(locale, texts[locale].alreadyRegistered, this.signInPage);
  }
}
