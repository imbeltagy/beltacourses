export type EmailLocale = 'ar' | 'en';

/**
 * Every template and the `{{variables}}` its HTML and subject expect. A
 * template is added here and in `@repo/frontend-emails` — the compiler then
 * forces every caller to supply exactly these values.
 */
export interface EmailTemplates {
  'account-created': {
    name: string;
    email: string;
    setPasswordUrl: string;
    expiresInHours: number;
  };
  'verify-email': {
    name: string;
    verifyUrl: string;
    expiresInHours: number;
  };
  'reset-password': {
    name: string;
    resetUrl: string;
    expiresInMinutes: number;
  };
  'academy-invitation': {
    academyName: string;
    roleName: string;
    invitationUrl: string;
    expiresInDays: number;
  };
  'academy-member-removed': { name: string; academyName: string };
  'academy-member-left': { name: string; academyName: string };
  'profit-share': {
    name: string;
    academyName: string;
    profitShare: number;
  };
  'refund-rejected': { name: string; courseTitle: string; reason: string };
  'login-notification': { name: string; time: string };
}

export type EmailTemplateName = keyof EmailTemplates;

export interface SendEmailInput<T extends EmailTemplateName> {
  to: string;
  /** Already resolved — use `resolveEmailLocale` on an `Accept-Language` value. */
  locale: EmailLocale;
  variables: EmailTemplates[T];
}

export interface RawEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
}
