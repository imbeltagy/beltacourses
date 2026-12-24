import { Logger } from '@nestjs/common';

const env: { NODE_ENV: string | undefined } = { NODE_ENV: undefined };
jest.mock('../../src/email/email.constants', () => ({
  get NODE_ENV() {
    return env.NODE_ENV;
  },
}));

import { EmailService, fillVariables } from '../../src/email/email.service';

describe('fillVariables', () => {
  it('replaces placeholders, with or without inner spaces', () => {
    expect(
      fillVariables('Hi {{name}} {{ n }}', { name: 'A', n: 2 }, false),
    ).toBe('Hi A 2');
  });

  it('escapes values for HTML only when asked', () => {
    const vars = { name: '<b>"x" & \'y\'</b>' };
    expect(fillVariables('{{name}}', vars, true)).toBe(
      '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;',
    );
    expect(fillVariables('{{name}}', vars, false)).toBe(vars.name);
  });

  it('throws on a variable that was not provided', () => {
    expect(() => fillVariables('{{missing}}', {}, true)).toThrow(/missing/);
  });
});

describe('EmailService', () => {
  let templates: { load: jest.Mock };
  let mail: { send: jest.Mock };
  let service: EmailService;

  beforeEach(() => {
    templates = {
      load: jest.fn().mockResolvedValue({
        subject: 'Welcome {{name}}',
        html: '<a href="{{setPasswordUrl}}">{{name}}</a>',
        text: '{{name}} {{setPasswordUrl}}',
      }),
    };
    mail = { send: jest.fn().mockResolvedValue(undefined) };
    service = new EmailService(templates as never, mail as never);
  });

  it('loads the template for the locale and sends it filled in', async () => {
    await service.send('account-created', {
      to: 'a@b.com',
      locale: 'ar',
      variables: {
        name: 'Jane <script>',
        email: 'a@b.com',
        setPasswordUrl: 'https://x.test/ar/login?a=1&b=2',
        expiresInHours: 6,
      },
    });

    expect(templates.load).toHaveBeenCalledWith('account-created', 'ar');
    expect(mail.send).toHaveBeenCalledWith({
      to: 'a@b.com',
      subject: 'Welcome Jane <script>',
      html: '<a href="https://x.test/ar/login?a=1&amp;b=2">Jane &lt;script&gt;</a>',
      text: 'Jane <script> https://x.test/ar/login?a=1&b=2',
    });
  });

  it('does not send when the template cannot be loaded', async () => {
    templates.load.mockRejectedValue(new Error('no file'));
    await expect(
      service.send('account-created', {
        to: 'a@b.com',
        locale: 'en',
        variables: {
          name: 'J',
          email: 'a@b.com',
          setPasswordUrl: 'u',
          expiresInHours: 6,
        },
      }),
    ).rejects.toThrow('no file');
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('propagates a mail server failure', async () => {
    mail.send.mockRejectedValue(new Error('refused'));
    await expect(
      service.send('account-created', {
        to: 'a@b.com',
        locale: 'en',
        variables: {
          name: 'J',
          email: 'a@b.com',
          setPasswordUrl: 'u',
          expiresInHours: 6,
        },
      }),
    ).rejects.toThrow('refused');
  });

  describe('development log', () => {
    const input = {
      to: 'a@b.com',
      locale: 'en' as const,
      variables: {
        name: 'Jane',
        email: 'a@b.com',
        setPasswordUrl: 'https://x.test/login?token=secret',
        expiresInHours: 6,
      },
    };
    let log: jest.SpyInstance;

    beforeEach(() => {
      log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    });

    afterEach(() => {
      env.NODE_ENV = undefined;
      log.mockRestore();
    });

    it('logs the template, recipient and variables, then sends', async () => {
      env.NODE_ENV = 'development';

      await service.send('account-created', input);

      expect(log).toHaveBeenCalledTimes(1);
      const [line] = log.mock.calls[0] as [string];
      expect(line).toContain('account-created');
      expect(line).toContain('a@b.com');
      expect(line).toContain(JSON.stringify(input.variables));
      expect(mail.send).toHaveBeenCalledTimes(1);
    });

    it('still logs when the send fails', async () => {
      env.NODE_ENV = 'development';
      mail.send.mockRejectedValue(new Error('refused'));

      await expect(service.send('account-created', input)).rejects.toThrow(
        'refused',
      );
      expect(log).toHaveBeenCalledWith(expect.stringContaining('token=secret'));
    });

    it.each([undefined, '', 'production', 'test', 'Development'])(
      'sends without logging when NODE_ENV is %j',
      async (value) => {
        env.NODE_ENV = value;

        await service.send('account-created', input);

        expect(log).not.toHaveBeenCalled();
        expect(mail.send).toHaveBeenCalledTimes(1);
      },
    );
  });
});
