import { ErrorCode } from '@repo/backend/errors';
import { Role } from '@repo/db';
import type { AcademyInvitationsRepository } from '../../src/academies/academy-invitations.repository';
import { InvitationAnswersService } from '../../src/academies/invitation-answers.service';
import { hashInvitationToken } from '../../src/academies/invitation-token.util';
import type { PasswordService } from '../../src/iam/modules/auth/password.service';
import type { UserService } from '../../src/iam/modules/user/user.service';
import { errorWith } from '../helpers/error-with';
import { academyRow, invitationWithAcademyRow, userRow } from '../helpers/rows';

const EMAIL = 'new@beltacourses.com';
const caller = { id: 'user-1', email: 'New@BeltaCourses.com' };
const registration = {
  invitation_token: 'a-token',
  name: 'Jane',
  password: 'correcthorse',
};
const account = (email: string, role: Role = Role.student) => ({
  id: 'user-1',
  email,
  role,
});

describe('InvitationAnswersService', () => {
  let repository: Record<
    'findByTokenHash' | 'findAccounts' | 'accept' | 'decline',
    jest.Mock
  >;
  let users: { createInvited: jest.Mock };
  let service: InvitationAnswersService;

  beforeEach(() => {
    repository = {
      findByTokenHash: jest.fn().mockResolvedValue(invitationWithAcademyRow()),
      findAccounts: jest.fn().mockResolvedValue([]),
      accept: jest.fn().mockResolvedValue(undefined),
      decline: jest.fn().mockResolvedValue(true),
    };
    users = { createInvited: jest.fn().mockResolvedValue(userRow()) };
    service = new InvitationAnswersService(
      repository as unknown as AcademyInvitationsRepository,
      { hash: () => Promise.resolve('hashed') } as unknown as PasswordService,
      users as unknown as UserService,
    );
  });

  describe.each([
    ['lookup', () => service.lookup('a-token')],
    ['accept', () => service.accept(caller, 'a-token')],
    ['decline', () => service.decline(caller, 'a-token')],
    ['register', () => service.register(registration)],
  ])('%s', (_, run) => {
    it('finds the invitation by the hash of the token', async () => {
      await run();

      expect(repository.findByTokenHash).toHaveBeenCalledWith(
        hashInvitationToken('a-token'),
      );
    });

    it.each([
      ['unknown', null],
      ['expired', invitationWithAcademyRow({ expires_at: new Date(0) })],
      ['accepted', invitationWithAcademyRow({ status: 'accepted' })],
      ['declined', invitationWithAcademyRow({ status: 'declined' })],
      ['cancelled', invitationWithAcademyRow({ status: 'cancelled' })],
    ])('refuses the token of an %s invitation', async (_, invitation) => {
      repository.findByTokenHash.mockResolvedValue(invitation);

      await expect(run()).rejects.toThrow(
        errorWith(ErrorCode.INVALID_INVITATION_TOKEN),
      );
      expect(repository.accept).not.toHaveBeenCalled();
      expect(repository.decline).not.toHaveBeenCalled();
      expect(users.createInvited).not.toHaveBeenCalled();
    });
  });

  describe('lookup', () => {
    it.each([
      ['no account', [], EMAIL, false],
      [
        'an account typed differently',
        ['New@BeltaCourses.com'],
        'New@BeltaCourses.com',
        true,
      ],
      ['an exact match among several', ['NEW@x', EMAIL], EMAIL, true],
    ])('gives the email of %s', async (_, emails, email, has_account) => {
      repository.findAccounts.mockResolvedValue(
        emails.map((typed) => account(typed)),
      );

      await expect(service.lookup('a-token')).resolves.toEqual({
        academy: academyRow(),
        email,
        role: 'teacher',
        has_account,
      });
      expect(repository.findAccounts).toHaveBeenCalledWith(EMAIL);
    });
  });

  it.each(['accept', 'decline'] as const)(
    '%s refuses another account',
    async (answer) => {
      await expect(
        service[answer]({ id: 'user-2', email: 'other@x.com' }, 'a-token'),
      ).rejects.toThrow(errorWith(ErrorCode.INVITATION_FOR_ANOTHER_ACCOUNT));
      expect(repository[answer]).not.toHaveBeenCalled();
    },
  );

  it('accepts as the caller, whatever the case of their email', async () => {
    repository.findAccounts.mockResolvedValue([account(caller.email)]);

    await service.accept(caller, 'a-token');

    expect(repository.accept).toHaveBeenCalledWith(
      'user-1',
      invitationWithAcademyRow(),
    );
  });

  it.each([Role.admin, Role.super_admin])('refuses an %s', async (role) => {
    repository.findAccounts.mockResolvedValue([
      account(EMAIL),
      account(caller.email, role),
    ]);

    await expect(service.accept(caller, 'a-token')).rejects.toThrow(
      errorWith(ErrorCode.STAFF_CANNOT_JOIN_ACADEMY),
    );
    expect(repository.accept).not.toHaveBeenCalled();
  });

  describe('register', () => {
    const avatar = {
      buffer: Buffer.from('avatar'),
      originalname: 'avatar.png',
      mimetype: 'image/png',
      size: 6,
    };

    it('creates the account from the invitation', async () => {
      await expect(service.register(registration, avatar)).resolves.toEqual(
        userRow(),
      );
      expect(users.createInvited).toHaveBeenCalledWith(
        invitationWithAcademyRow(),
        { name: 'Jane', hashedPassword: 'hashed' },
        avatar,
      );
    });

    it('refuses an email that has an account, however it is typed', async () => {
      repository.findAccounts.mockResolvedValue([account(caller.email)]);

      await expect(service.register(registration)).rejects.toThrow(
        errorWith(ErrorCode.EMAIL_ALREADY_EXISTS),
      );
      expect(users.createInvited).not.toHaveBeenCalled();
    });
  });

  it('refuses to decline an invitation that was answered meanwhile', async () => {
    repository.decline.mockResolvedValue(false);

    await expect(service.decline(caller, 'a-token')).rejects.toThrow(
      errorWith(ErrorCode.INVALID_INVITATION_TOKEN),
    );
  });
});
