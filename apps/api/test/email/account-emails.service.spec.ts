import { Logger } from '@nestjs/common';
import { Role } from '../../src/iam/prisma/generated/enums';

process.env.CLIENT_FRONTEND_URL = 'https://app.example.com/';
process.env.ADMIN_FRONTEND_URL = 'https://admin.example.com';

import { AccountEmailsService } from '../../src/email/account-emails.service';

const student = {
  name: 'Jane',
  email: 'j@x.com',
  role: Role.student,
  hashed_password: null,
};
const admin = { ...student, name: 'Ann', email: 'a@x.com', role: Role.admin };

describe('AccountEmailsService', () => {
  let emailService: { send: jest.Mock };
  let service: AccountEmailsService;

  beforeEach(() => {
    emailService = { send: jest.fn().mockResolvedValue(undefined) };
    service = new AccountEmailsService(emailService as never);
  });

  describe('sendAccountCreated', () => {
    it('links a client to the public app in their locale', async () => {
      await service.sendAccountCreated(student, 'a.b.c', 'ar');

      expect(emailService.send).toHaveBeenCalledWith('account-created', {
        to: 'j@x.com',
        locale: 'ar',
        variables: {
          name: 'Jane',
          email: 'j@x.com',
          setPasswordUrl:
            'https://app.example.com/ar/reset-password?token=a.b.c&first_password=true',
          expiresInHours: 6,
        },
      });
    });

    it('links an admin to the admin app', async () => {
      await service.sendAccountCreated(admin, 'a.b.c', 'en');

      expect(emailService.send).toHaveBeenCalledWith(
        'account-created',
        expect.objectContaining({
          variables: expect.objectContaining({
            setPasswordUrl:
              'https://admin.example.com/en/reset-password?token=a.b.c&first_password=true',
          }),
        }),
      );
    });
  });

  describe('sendPasswordReset', () => {
    it('sends a 30 minute link without first_password to a user who has one', async () => {
      await service.sendPasswordReset(
        { ...student, hashed_password: 'hash' },
        'a.b.c',
        'en',
      );

      expect(emailService.send).toHaveBeenCalledWith('reset-password', {
        to: 'j@x.com',
        locale: 'en',
        variables: {
          name: 'Jane',
          resetUrl: 'https://app.example.com/en/reset-password?token=a.b.c',
          expiresInMinutes: 30,
        },
      });
    });

    it('adds first_password for a user with no password', async () => {
      await service.sendPasswordReset(admin, 'a.b.c', 'en');

      expect(emailService.send).toHaveBeenCalledWith(
        'reset-password',
        expect.objectContaining({
          variables: expect.objectContaining({
            resetUrl:
              'https://admin.example.com/en/reset-password?token=a.b.c&first_password=true',
          }),
        }),
      );
    });
  });

  describe('sendEmailConfirmation', () => {
    it.each([
      ['a client to the public app', student, 'https://app.example.com'],
      ['an admin to the admin app', admin, 'https://admin.example.com'],
    ])('links %s for 24 hours', async (_, user, frontend) => {
      await expect(
        service.sendEmailConfirmation(user, 'a-token', 'ar'),
      ).resolves.toBe(true);

      expect(emailService.send).toHaveBeenCalledWith('verify-email', {
        to: user.email,
        locale: 'ar',
        variables: {
          name: user.name,
          verifyUrl: `${frontend}/ar/confirm-email?token=a-token`,
          expiresInHours: 24,
        },
      });
    });
  });

  it.each([
    ['sendAcademyMemberRemoved', 'academy-member-removed'],
    ['sendAcademyMemberLeft', 'academy-member-left'],
  ] as const)('%s sends %s', async (method, template) => {
    await service[method](student, 'Belta Academy', 'ar');

    expect(emailService.send).toHaveBeenCalledWith(template, {
      to: 'j@x.com',
      locale: 'ar',
      variables: { name: 'Jane', academyName: 'Belta Academy' },
    });
  });

  it.each([
    ['en', 'teacher', 'teacher'],
    ['en', 'academy_moderator', 'moderator'],
    ['ar', 'teacher', 'معلّم'],
    ['ar', 'academy_moderator', 'مشرف'],
  ] as const)(
    'invites in %s as %s, linking to the public app',
    async (locale, role, roleName) => {
      await service.sendAcademyInvitation(
        {
          email: 'new@x.com',
          role,
          academyName: 'Belta Academy',
          token: 'a-token',
        },
        locale,
      );

      expect(emailService.send).toHaveBeenCalledWith('academy-invitation', {
        to: 'new@x.com',
        locale,
        variables: {
          academyName: 'Belta Academy',
          roleName,
          invitationUrl: `https://app.example.com/${locale}/invitation?token=a-token`,
          expiresInDays: 7,
        },
      });
    },
  );

  it('swallows a send failure so the request still succeeds', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    emailService.send.mockRejectedValue(new Error('mail down'));

    await expect(
      service.sendAccountCreated(student, 'a.b.c', 'en'),
    ).resolves.toBeUndefined();
    await expect(
      service.sendPasswordReset(student, 'a.b.c', 'en'),
    ).resolves.toBeUndefined();
    await expect(
      service.sendEmailConfirmation(student, 'a-token', 'en'),
    ).resolves.toBe(false);
    await expect(
      service.sendAcademyMemberRemoved(student, 'Belta Academy', 'en'),
    ).resolves.toBeUndefined();
  });

  it('tells a teacher their new share', async () => {
    await service.sendProfitShare(
      student,
      { academyName: 'Belta Academy', profitShare: 40 },
      'en',
    );

    expect(emailService.send).toHaveBeenCalledWith('profit-share', {
      to: 'j@x.com',
      locale: 'en',
      variables: {
        name: 'Jane',
        academyName: 'Belta Academy',
        profitShare: 40,
      },
    });
  });
});
