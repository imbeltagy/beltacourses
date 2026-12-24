import { Injectable } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import {
  NODEMAILER_PASS,
  NODEMAILER_SENDER_EMAIL,
  NODEMAILER_USER,
} from './email.constants';
import type { RawEmail } from './email.types';

const SENDER_NAME = 'BeltaCourses';
const AUTOMATED_MAIL_HEADERS = {
  'Auto-Submitted': 'auto-generated',
  'X-Auto-Response-Suppress': 'All',
};

/** The only class that knows nodemailer (and Gmail behind it) exists. */
@Injectable()
export class MailAdapter {
  private readonly transporter: Transporter;
  private readonly senderEmail: string;

  constructor() {
    const missing = Object.entries({
      NODEMAILER_USER,
      NODEMAILER_PASS,
      NODEMAILER_SENDER_EMAIL,
    })
      .filter(([, value]) => !value)
      .map(([name]) => name);
    if (missing.length > 0) {
      throw new Error(
        `Email is not configured, missing: ${missing.join(', ')}`,
      );
    }

    this.senderEmail = NODEMAILER_SENDER_EMAIL as string;
    this.transporter = createTransport({
      service: 'gmail',
      auth: { user: NODEMAILER_USER, pass: NODEMAILER_PASS },
    });
  }

  async send(email: RawEmail): Promise<void> {
    await this.transporter.sendMail({
      from: { name: SENDER_NAME, address: this.senderEmail },
      ...email,
      headers: AUTOMATED_MAIL_HEADERS,
    });
  }
}
