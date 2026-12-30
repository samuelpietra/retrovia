import { Injectable } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import { requireEnv } from '../config/require-env.js';

export interface Email {
  subject: string;
  html: string;
  text: string;
}

// The defaults go up to 10 minutes, and stopping the API waits for each email.
const TIMEOUT_MS = 10_000;

function connect(url: string) {
  return createTransport({
    url,
    // Otherwise, a server without encryption gets the password and the links in plain text.
    requireTLS: new URL(url).hostname !== 'localhost',
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: TIMEOUT_MS,
  });
}

@Injectable()
export class EmailService {
  private readonly transport = connect(requireEnv('SMTP_URL'));
  private readonly from = requireEnv('EMAIL_FROM');

  async send(to: string, email: Email): Promise<void> {
    await this.transport.sendMail({ from: this.from, to, ...email });
  }
}
