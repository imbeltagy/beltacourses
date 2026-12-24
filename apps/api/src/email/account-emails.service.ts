import { Injectable, Logger } from '@nestjs/common';
import { isModerator } from '../iam/constants/auth.constants';
import {
  FIRST_PASSWORD_TOKEN_TTL_SECONDS,
  FORGOT_PASSWORD_TOKEN_TTL_SECONDS,
} from '../iam/constants/token.constants';
import { EMAIL_CONFIRMATION_TOKEN_TTL_SECONDS } from '../iam/constants/email-confirmation.constants';
import {
  EmailService,
  type EmailLocale,
  type EmailTemplateName,
  type SendEmailInput,
} from '@repo/backend/email';
import type { User } from '@repo/db';
import { ADMIN_FRONTEND_URL, CLIENT_FRONTEND_URL } from './email.constants';

type Recipient = Pick<User, 'name' | 'email' | 'role' | 'hashed_password'>;

@Injectable()
export class AccountEmailsService {
  private readonly logger = new Logger(AccountEmailsService.name);

  constructor(private readonly emailService: EmailService) {
    const missing = Object.entries({ CLIENT_FRONTEND_URL, ADMIN_FRONTEND_URL })
      .filter(([, value]) => !value)
      .map(([name]) => name);
    if (missing.length > 0) {
      throw new Error(`Account emails need ${missing.join(', ')} to be set`);
    }
  }

  async sendAccountCreated(
    user: Recipient,
    token: string,
    locale: EmailLocale,
  ): Promise<void> {
    await this.send('account-created', {
      to: user.email,
      locale,
      variables: {
        name: user.name,
        email: user.email,
        setPasswordUrl: this.resetPasswordUrl(user, token, locale),
        expiresInHours: FIRST_PASSWORD_TOKEN_TTL_SECONDS / 3600,
      },
    });
  }

  async sendPasswordReset(
    user: Recipient,
    token: string,
    locale: EmailLocale,
  ): Promise<void> {
    await this.send('reset-password', {
      to: user.email,
      locale,
      variables: {
        name: user.name,
        resetUrl: this.resetPasswordUrl(user, token, locale),
        expiresInMinutes: FORGOT_PASSWORD_TOKEN_TTL_SECONDS / 60,
      },
    });
  }

  /** False when the email could not be sent. */
  async sendEmailConfirmation(
    user: Recipient,
    token: string,
    locale: EmailLocale,
  ): Promise<boolean> {
    const query = new URLSearchParams({ token });
    return this.send('verify-email', {
      to: user.email,
      locale,
      variables: {
        name: user.name,
        verifyUrl: this.pageUrl(user, locale, 'confirm-email', query),
        expiresInHours: EMAIL_CONFIRMATION_TOKEN_TTL_SECONDS / 3600,
      },
    });
  }

  async sendAcademyMemberRemoved(
    user: Pick<User, 'name' | 'email'>,
    academyName: string,
    locale: EmailLocale,
  ): Promise<void> {
    await this.send('academy-member-removed', {
      to: user.email,
      locale,
      variables: { name: user.name, academyName },
    });
  }

  async sendAcademyMemberLeft(
    user: Pick<User, 'name' | 'email'>,
    academyName: string,
    locale: EmailLocale,
  ): Promise<void> {
    await this.send('academy-member-left', {
      to: user.email,
      locale,
      variables: { name: user.name, academyName },
    });
  }

  private resetPasswordUrl(
    user: Recipient,
    token: string,
    locale: EmailLocale,
  ): string {
    const query = new URLSearchParams({ token });
    if (user.hashed_password === null) query.set('first_password', 'true');

    return this.pageUrl(user, locale, 'reset-password', query);
  }

  private pageUrl(
    user: Recipient,
    locale: EmailLocale,
    page: string,
    query: URLSearchParams,
  ): string {
    const base = isModerator(user.role)
      ? ADMIN_FRONTEND_URL
      : CLIENT_FRONTEND_URL;
    return `${(base ?? '').replace(/\/+$/, '')}/${locale}/${page}?${query.toString()}`;
  }

  private async send<T extends EmailTemplateName>(
    template: T,
    input: SendEmailInput<T>,
  ): Promise<boolean> {
    try {
      await this.emailService.send(template, input);
      return true;
    } catch (error) {
      this.logger.error(
        `Could not send the ${template} email: ${(error as Error).message}`,
      );
      return false;
    }
  }
}
