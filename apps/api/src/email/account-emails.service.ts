import { Injectable, Logger } from '@nestjs/common';
import {
  INVITATION_TTL_DAYS,
  type InvitableRole,
} from '../iam/constants/academies.constants';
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
import type { User } from '../iam/types/user.types';
import {
  ADMIN_FRONTEND_URL,
  CLIENT_FRONTEND_URL,
  INVITED_ROLE_NAMES,
} from './email.constants';

type Recipient = Pick<User, 'name' | 'email' | 'role' | 'hashed_password'>;

type Invitation = {
  email: string;
  role: InvitableRole;
  academyName: string;
  token: string;
};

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
        verifyUrl: this.pageUrl(
          this.frontendOf(user),
          locale,
          'confirm-email',
          query,
        ),
        expiresInHours: EMAIL_CONFIRMATION_TOKEN_TTL_SECONDS / 3600,
      },
    });
  }

  async sendAcademyInvitation(
    { email, role, academyName, token }: Invitation,
    locale: EmailLocale,
  ): Promise<void> {
    const query = new URLSearchParams({ token });
    await this.send('academy-invitation', {
      to: email,
      locale,
      variables: {
        academyName,
        roleName: INVITED_ROLE_NAMES[locale][role],
        invitationUrl: this.pageUrl(
          CLIENT_FRONTEND_URL,
          locale,
          'invitation',
          query,
        ),
        expiresInDays: INVITATION_TTL_DAYS,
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

  async sendProfitShare(
    user: Pick<User, 'name' | 'email'>,
    { academyName, profitShare }: { academyName: string; profitShare: number },
    locale: EmailLocale,
  ): Promise<void> {
    await this.send('profit-share', {
      to: user.email,
      locale,
      variables: { name: user.name, academyName, profitShare },
    });
  }

  async sendRefundRejected(
    user: Pick<User, 'name' | 'email'>,
    { courseTitle, reason }: { courseTitle: string; reason: string },
    locale: EmailLocale,
  ): Promise<void> {
    await this.send('refund-rejected', {
      to: user.email,
      locale,
      variables: { name: user.name, courseTitle, reason },
    });
  }

  private resetPasswordUrl(
    user: Recipient,
    token: string,
    locale: EmailLocale,
  ): string {
    const query = new URLSearchParams({ token });
    if (user.hashed_password === null) query.set('first_password', 'true');

    return this.pageUrl(this.frontendOf(user), locale, 'reset-password', query);
  }

  private frontendOf({ role }: Recipient): string | undefined {
    return isModerator(role) ? ADMIN_FRONTEND_URL : CLIENT_FRONTEND_URL;
  }

  private pageUrl(
    base: string | undefined,
    locale: EmailLocale,
    page: string,
    query: URLSearchParams,
  ): string {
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
