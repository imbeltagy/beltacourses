import { ErrorCode } from '@repo/backend/errors';
import { AcademyRole, Role } from '../../../../src/iam/prisma/generated/client';
import type { AcademyInvitationsRepository } from '../../../../src/iam/modules/invitations/academy-invitations.repository';
import { AcademyInvitationsService } from '../../../../src/iam/modules/invitations/academy-invitations.service';
import { hashInvitationToken } from '../../../../src/iam/utils/invitation-token.util';
import type { AccountEmailsService } from '../../../../src/email/account-emails.service';
import type { RequestUser } from '../../../../src/iam/types/auth.types';
import { errorWith } from '../../../helpers/error-with';
import { academyRow, invitationRow } from '../../../helpers/rows';

const DAY = 24 * 60 * 60 * 1000;
const EMAIL = 'new@beltacourses.com';

const accessAs = (role: AcademyRole | null) => ({
  academy: academyRow(),
  role,
});
const caller = {
  id: 'user-1',
  role: Role.teacher,
  permissions: [],
} as unknown as RequestUser;
const account = (role: Role, id = 'user-2') => ({ id, email: EMAIL, role });
const afterResponse = () => new Promise((resolve) => setImmediate(resolve));

describe('AcademyInvitationsService', () => {
  let repository: Record<
    | 'findMany'
    | 'findPending'
    | 'create'
    | 'renew'
    | 'cancel'
    | 'findAccounts'
    | 'hasActiveMember',
    jest.Mock
  >;
  let emails: { sendAcademyInvitation: jest.Mock };
  let service: AcademyInvitationsService;

  beforeEach(() => {
    repository = {
      findMany: jest.fn().mockResolvedValue({ items: [], total: 0 }),
      findPending: jest.fn().mockResolvedValue(invitationRow()),
      create: jest.fn().mockResolvedValue(invitationRow()),
      renew: jest.fn().mockResolvedValue(invitationRow()),
      cancel: jest.fn().mockResolvedValue(1),
      findAccounts: jest.fn().mockResolvedValue([]),
      hasActiveMember: jest.fn().mockResolvedValue(false),
    };
    emails = { sendAcademyInvitation: jest.fn().mockResolvedValue(undefined) };
    service = new AcademyInvitationsService(
      repository as unknown as AcademyInvitationsRepository,
      emails as unknown as AccountEmailsService,
    );
  });

  describe('list', () => {
    const query = {
      page: 1,
      limit: 20,
      role: AcademyRole.academy_moderator,
      status: 'expired' as const,
    };

    it.each([null, AcademyRole.owner])(
      'gives %s what they filter by',
      async (role) => {
        repository.findMany.mockResolvedValue({
          items: [invitationRow()],
          total: 1,
        });

        await expect(service.list(accessAs(role), query)).resolves.toEqual({
          data: [invitationRow()],
          meta: { total: 1, page: 1, limit: 20 },
        });
        expect(repository.findMany).toHaveBeenCalledWith('academy-1', query);
      },
    );

    it('gives a moderator only teacher invitations, whatever they filter by', async () => {
      await service.list(accessAs(AcademyRole.academy_moderator), query);

      expect(repository.findMany).toHaveBeenCalledWith('academy-1', {
        ...query,
        role: AcademyRole.teacher,
      });
    });
  });

  const actions = [
    [
      'send',
      'create',
      (role: AcademyRole | null) =>
        service.send(
          accessAs(role),
          caller,
          { email: EMAIL, role: AcademyRole.teacher },
          'ar',
        ),
    ],
    [
      'resend',
      'renew',
      (role: AcademyRole | null) =>
        service.resend(accessAs(role), 'invitation-1', 'ar'),
    ],
  ] as const;

  describe.each(actions)('%s', (_, write, run) => {
    it('stores only the hash for 7 days and emails the token after answering', async () => {
      const before = Date.now();

      await expect(run(AcademyRole.owner)).resolves.toEqual(invitationRow());
      expect(emails.sendAcademyInvitation).not.toHaveBeenCalled();
      await afterResponse();

      const [invitation, locale] = emails.sendAcademyInvitation.mock
        .calls[0] as [{ token: string }, string];
      expect(invitation).toMatchObject({
        email: EMAIL,
        role: 'teacher',
        academyName: 'Belta Academy',
      });
      expect(locale).toBe('ar');

      const data = (repository[write].mock.calls[0] as unknown[]).at(-1) as {
        token_hash: string;
        expires_at: Date;
      };
      expect(data.token_hash).toBe(hashInvitationToken(invitation.token));
      expect(JSON.stringify(data)).not.toContain(invitation.token);
      const lifetime = data.expires_at.getTime() - before;
      expect(Math.round(lifetime / DAY)).toBe(7);
    });

    it.each([
      [AcademyRole.owner, Role.admin],
      [AcademyRole.owner, Role.super_admin],
      [AcademyRole.academy_moderator, Role.admin],
    ])(
      'gives %s the usual answer for the email of an %s and sends nothing',
      async (caller, staffRole) => {
        const usual = await run(caller);
        await afterResponse();
        const usualCalls = Object.values(repository).map(
          ({ mock }) => mock.calls.length,
        );
        jest.clearAllMocks();
        repository.findAccounts.mockResolvedValue([
          account(Role.student, 'user-3'),
          account(staffRole),
        ]);

        await expect(run(caller)).resolves.toEqual(usual);
        await afterResponse();

        expect(
          Object.values(repository).map(({ mock }) => mock.calls.length),
        ).toEqual(usualCalls);
        expect(emails.sendAcademyInvitation).not.toHaveBeenCalled();
      },
    );

    it('tells an admin that staff cannot join', async () => {
      repository.findAccounts.mockResolvedValue([account(Role.admin)]);

      await expect(run(null)).rejects.toThrow(
        errorWith(ErrorCode.STAFF_CANNOT_JOIN_ACADEMY),
      );
      expect(repository[write]).not.toHaveBeenCalled();
    });

    it('refuses a current member', async () => {
      repository.findAccounts.mockResolvedValue([account(Role.teacher)]);
      repository.hasActiveMember.mockResolvedValue(true);

      await expect(run(AcademyRole.owner)).rejects.toThrow(
        errorWith(ErrorCode.ALREADY_ACADEMY_MEMBER),
      );
      expect(repository.hasActiveMember).toHaveBeenCalledWith('academy-1', [
        'user-2',
      ]);
      expect(repository[write]).not.toHaveBeenCalled();
    });
  });

  describe('send', () => {
    const send = (role: AcademyRole | null) =>
      service.send(
        accessAs(role),
        caller,
        { email: EMAIL, role: AcademyRole.academy_moderator },
        'en',
      );

    const withShare = (role: AcademyRole | null, admin: RequestUser) =>
      service.send(
        accessAs(role),
        admin,
        { email: EMAIL, role: AcademyRole.teacher, profit_share: 40 },
        'en',
      );
    const adminWith = (...permissions: string[]) =>
      ({
        id: 'admin-1',
        role: Role.admin,
        permissions,
      }) as unknown as RequestUser;

    it('keeps the proposed share', async () => {
      await withShare(AcademyRole.academy_moderator, caller);
      await withShare(null, adminWith('academies:set_profit_share'));

      expect(repository.create).toHaveBeenLastCalledWith(
        expect.objectContaining({ profit_share: 40 }),
      );
    });

    it('refuses a share from an admin who may not set one', async () => {
      await expect(
        withShare(null, adminWith('academies:send_invitation')),
      ).rejects.toThrow(errorWith(ErrorCode.FORBIDDEN));
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('records who invited', async () => {
      await send(null);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          academy_id: 'academy-1',
          email: EMAIL,
          role: AcademyRole.academy_moderator,
          invited_by: 'user-1',
        }),
      );
    });

    it('refuses a moderator inviting a moderator', async () => {
      await expect(send(AcademyRole.academy_moderator)).rejects.toThrow(
        errorWith(ErrorCode.FORBIDDEN),
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('refuses a second pending invitation', async () => {
      repository.create.mockResolvedValue(null);

      await expect(send(AcademyRole.owner)).rejects.toThrow(
        errorWith(ErrorCode.INVITATION_ALREADY_PENDING),
      );
      await afterResponse();
      expect(emails.sendAcademyInvitation).not.toHaveBeenCalled();
    });
  });

  describe.each([
    [
      'resend',
      'renew',
      null,
      (role: AcademyRole) =>
        service.resend(accessAs(role), 'invitation-1', 'en'),
    ],
    [
      'cancel',
      'cancel',
      0,
      (role: AcademyRole) => service.cancel(accessAs(role), 'invitation-1'),
    ],
  ] as const)('%s', (_, write, unchanged, run) => {
    const notFound = errorWith(ErrorCode.INVITATION_NOT_FOUND);

    it('looks the invitation up in the academy', async () => {
      await run(AcademyRole.academy_moderator);

      expect(repository.findPending).toHaveBeenCalledWith(
        'academy-1',
        'invitation-1',
      );
      expect(repository[write]).toHaveBeenCalledTimes(1);
    });

    it('404s one that is unknown or answered', async () => {
      repository.findPending.mockResolvedValue(null);

      await expect(run(AcademyRole.owner)).rejects.toThrow(notFound);
      expect(repository[write]).not.toHaveBeenCalled();
    });

    it('404s a moderator invitation for a moderator', async () => {
      repository.findPending.mockResolvedValue(
        invitationRow({ role: AcademyRole.academy_moderator }),
      );

      await expect(run(AcademyRole.academy_moderator)).rejects.toThrow(
        notFound,
      );
      expect(repository[write]).not.toHaveBeenCalled();
    });

    it('404s one that was answered meanwhile', async () => {
      repository[write].mockResolvedValue(unchanged);

      await expect(run(AcademyRole.owner)).rejects.toThrow(notFound);
      await afterResponse();
      expect(emails.sendAcademyInvitation).not.toHaveBeenCalled();
    });
  });
});
