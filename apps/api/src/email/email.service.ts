import { Injectable } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import { requireEnv } from '../config/require-env.js';

export interface Email {
  subject: string;
  html: string;
  text: string;
}

@Injectable()
export class EmailService {
  private readonly transport = createTransport(requireEnv('SMTP_URL'));
  private readonly from = requireEnv('EMAIL_FROM');

  async send(to: string, email: Email): Promise<void> {
    await this.transport.sendMail({ from: this.from, to, ...email });
  }
}
