import { Injectable, Logger } from '@nestjs/common';
import { EmailTemplatesAdapter } from './email-templates.adapter';
import { NODE_ENV } from './email.constants';
import { MailAdapter } from './mail.adapter';
import type { EmailTemplateName, SendEmailInput } from './email.types';

const VARIABLE = /\{\{\s*(\w+)\s*\}\}/g;

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Fills `{{name}}` placeholders; a variable the template needs but did not get is a bug, not a blank. */
export function fillVariables(
  source: string,
  variables: Record<string, string | number>,
  escape: boolean,
): string {
  return source.replace(VARIABLE, (_, name: string) => {
    const value = variables[name];
    if (value === undefined) {
      throw new Error(`Email variable "${name}" was not provided`);
    }
    const text = String(value);
    return escape
      ? text.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c] ?? c)
      : text;
  });
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    private readonly templates: EmailTemplatesAdapter,
    private readonly mail: MailAdapter,
  ) {}

  /**
   * Throws when the template cannot be rendered or the mail provider refuses.
   * Whether that should fail the caller's request is the caller's call.
   */
  async send<T extends EmailTemplateName>(
    template: T,
    input: SendEmailInput<T>,
  ): Promise<void> {
    this.logInDevelopment(template, input);

    const { html, text, subject } = await this.templates.load(
      template,
      input.locale,
    );
    const variables: Record<string, string | number> = { ...input.variables };

    await this.mail.send({
      to: input.to,
      subject: fillVariables(subject, variables, false),
      // Values are user data (a name can contain `<`), so they are escaped into HTML.
      html: fillVariables(html, variables, true),
      text: fillVariables(text, variables, false),
    });
  }

  /** Variables carry secrets such as reset links, so an unset NODE_ENV must not log. */
  private logInDevelopment<T extends EmailTemplateName>(
    template: T,
    { to, variables }: SendEmailInput<T>,
  ): void {
    if (NODE_ENV !== 'development') return;
    this.logger.log(
      `Email "${template}" to ${to}: ${JSON.stringify(variables)}`,
    );
  }
}
