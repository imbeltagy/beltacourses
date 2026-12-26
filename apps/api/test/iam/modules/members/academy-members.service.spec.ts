import { ErrorCode } from '@repo/backend/errors';
import { AcademyRole } from '../../../../src/iam/prisma/generated/client';
import type { AcademyMembersRepository } from '../../../../src/iam/modules/members/academy-members.repository';
import { AcademyMembersService } from '../../../../src/iam/modules/members/academy-members.service';
import type { AccountEmailsService } from '../../../../src/email/account-emails.service';
import { errorWith } from '../../../helpers/error-with';
import { academyMemberRow, academyRow, userRow } from '../../../helpers/rows';

const accessAs = (role: AcademyRole | null) => ({
  academy: academyRow(),
  role,
});

describe('AcademyMembersService', () => {
  let repository: {
    findMany: jest.Mock;
    findActive: jest.Mock;
    end: jest.Mock;
    findMembership: jest.Mock;
    setProfitShare: jest.Mock;
    findRoles: jest.Mock;
    findActiveUserIds: jest.Mock;
  };
  let emails: {
    sendAcademyMemberRemoved: jest.Mock;
    sendAcademyMemberLeft: jest.Mock;
    sendProfitShare: jest.Mock;
  };
  let service: AcademyMembersService;

  beforeEach(() => {
    repository = {
      findMany: jest.fn().mockResolvedValue({ items: [], total: 0 }),
      findActive: jest.fn().mockResolvedValue(academyMemberRow()),
      end: jest.fn().mockResolvedValue(1),
      findMembership: jest.fn().mockResolvedValue(academyMemberRow()),
      setProfitShare: jest.fn().mockResolvedValue(1),
      findRoles: jest.fn().mockResolvedValue([]),
      findActiveUserIds: jest.fn().mockResolvedValue([]),
    };
    emails = {
      sendAcademyMemberRemoved: jest.fn().mockResolvedValue(undefined),
      sendAcademyMemberLeft: jest.fn().mockResolvedValue(undefined),
      sendProfitShare: jest.fn().mockResolvedValue(undefined),
    };
    service = new AcademyMembersService(
      repository as unknown as AcademyMembersRepository,
      emails as unknown as AccountEmailsService,
    );
  });

  describe('list', () => {
    const query = {
      page: 1,
      limit: 20,
      search: 'jane',
      role: AcademyRole.owner,
      status: 'left' as const,
    };

    it.each([null, AcademyRole.owner, AcademyRole.academy_moderator])(
      'gives %s what they filter by',
      async (role) => {
        repository.findMany.mockResolvedValue({
          items: [academyMemberRow()],
          total: 1,
        });

        await expect(service.list(accessAs(role), query)).resolves.toEqual({
          data: [academyMemberRow()],
          meta: { total: 1, page: 1, limit: 20 },
        });
        expect(repository.findMany).toHaveBeenCalledWith('academy-1', query);
      },
    );

    it('gives a teacher only active teachers, whatever they filter by', async () => {
      await service.list(accessAs(AcademyRole.teacher), query);

      expect(repository.findMany).toHaveBeenCalledWith('academy-1', {
        ...query,
        role: AcademyRole.teacher,
        status: 'active',
      });
    });
  });

  describe('remove', () => {
    it.each([
      [AcademyRole.owner, AcademyRole.academy_moderator],
      [AcademyRole.owner, AcademyRole.teacher],
      [AcademyRole.academy_moderator, AcademyRole.teacher],
      [null, AcademyRole.academy_moderator],
      [null, AcademyRole.teacher],
    ])('lets %s remove %s and emails them', async (caller, target) => {
      repository.findActive.mockResolvedValue(
        academyMemberRow({ role: target }),
      );

      await service.remove(accessAs(caller), 'user-1', 'ar');

      expect(repository.findActive).toHaveBeenCalledWith('academy-1', 'user-1');
      expect(repository.end).toHaveBeenCalledWith('member-1');
      expect(emails.sendAcademyMemberRemoved).toHaveBeenCalledWith(
        userRow(),
        'Belta Academy',
        'ar',
      );
    });

    it.each([
      [
        AcademyRole.academy_moderator,
        AcademyRole.academy_moderator,
        ErrorCode.FORBIDDEN,
      ],
      [
        AcademyRole.academy_moderator,
        AcademyRole.owner,
        ErrorCode.ACADEMY_OWNER_CANNOT_LEAVE,
      ],
      [
        AcademyRole.owner,
        AcademyRole.owner,
        ErrorCode.ACADEMY_OWNER_CANNOT_LEAVE,
      ],
      [null, AcademyRole.owner, ErrorCode.ACADEMY_OWNER_CANNOT_LEAVE],
    ])('refuses %s removing %s with %s', async (caller, target, error) => {
      repository.findActive.mockResolvedValue(
        academyMemberRow({ role: target }),
      );

      await expect(
        service.remove(accessAs(caller), 'user-1', 'en'),
      ).rejects.toThrow(errorWith(error));
      expect(repository.end).not.toHaveBeenCalled();
      expect(emails.sendAcademyMemberRemoved).not.toHaveBeenCalled();
    });

    it('404s someone who is not an active member', async () => {
      repository.findActive.mockResolvedValue(null);

      await expect(
        service.remove(accessAs(AcademyRole.owner), 'user-2', 'en'),
      ).rejects.toThrow(errorWith(ErrorCode.ACADEMY_MEMBER_NOT_FOUND));
    });

    it('sends no second email when a parallel request already removed them', async () => {
      repository.end.mockResolvedValue(0);

      await expect(
        service.remove(accessAs(AcademyRole.owner), 'user-1', 'en'),
      ).rejects.toThrow(errorWith(ErrorCode.ACADEMY_MEMBER_NOT_FOUND));
      expect(emails.sendAcademyMemberRemoved).not.toHaveBeenCalled();
    });
  });

  describe('leave', () => {
    it('ends the membership and emails the person who left', async () => {
      await service.leave(accessAs(AcademyRole.teacher), 'user-1', 'en');

      expect(repository.end).toHaveBeenCalledWith('member-1');
      expect(emails.sendAcademyMemberLeft).toHaveBeenCalledWith(
        userRow(),
        'Belta Academy',
        'en',
      );
      expect(emails.sendAcademyMemberRemoved).not.toHaveBeenCalled();
    });

    it('404s when the membership ended meanwhile', async () => {
      repository.findActive.mockResolvedValue(null);

      await expect(
        service.leave(accessAs(AcademyRole.teacher), 'user-1', 'en'),
      ).rejects.toThrow(errorWith(ErrorCode.ACADEMY_MEMBER_NOT_FOUND));
    });
  });

  describe('setProfitShare', () => {
    const set = (caller: AcademyRole | null) =>
      service.setProfitShare(accessAs(caller), 'user-1', 40, 'ar');

    it.each([
      [AcademyRole.owner, AcademyRole.teacher],
      [AcademyRole.owner, AcademyRole.academy_moderator],
      [AcademyRole.academy_moderator, AcademyRole.teacher],
      [null, AcademyRole.teacher],
    ])('lets %s set it for %s and emails them', async (caller, target) => {
      repository.findMembership.mockResolvedValue(
        academyMemberRow({ role: target, deleted_at: new Date() }),
      );

      await set(caller);

      expect(repository.setProfitShare).toHaveBeenCalledWith('member-1', 40);
      expect(emails.sendProfitShare).toHaveBeenCalledWith(
        userRow(),
        { academyName: 'Belta Academy', profitShare: 40 },
        'ar',
      );
    });

    it.each([
      [AcademyRole.academy_moderator, AcademyRole.academy_moderator],
      [AcademyRole.owner, AcademyRole.owner],
      [null, AcademyRole.owner],
    ])('refuses %s setting it for %s', async (caller, target) => {
      repository.findMembership.mockResolvedValue(
        academyMemberRow({ role: target }),
      );

      await expect(set(caller)).rejects.toThrow(errorWith(ErrorCode.FORBIDDEN));
      expect(repository.setProfitShare).not.toHaveBeenCalled();
    });

    it.each([
      ['was never a member', null],
      [
        'deleted their account',
        academyMemberRow({ user: userRow({ deleted_at: new Date() }) }),
      ],
    ])('404s someone who %s', async (_, member) => {
      repository.findMembership.mockResolvedValue(member);

      await expect(set(AcademyRole.owner)).rejects.toThrow(
        errorWith(ErrorCode.ACADEMY_MEMBER_NOT_FOUND),
      );
    });

    it('sends no email when the share did not change', async () => {
      repository.setProfitShare.mockResolvedValue(0);

      await set(AcademyRole.owner);

      expect(emails.sendProfitShare).not.toHaveBeenCalled();
    });
  });

  it.each([
    [null, null],
    [academyMemberRow(), null],
    [academyMemberRow({ profit_share: 0 }), 0],
  ])('findProfitShare of %p is %p', async (member, share) => {
    repository.findMembership.mockResolvedValue(member);

    await expect(service.findProfitShare('academy-1', 'user-1')).resolves.toBe(
      share,
    );
  });

  it('passes on the roles and the active members', async () => {
    await expect(service.findRoles('user-1', ['academy-1'])).resolves.toEqual(
      [],
    );
    await expect(
      service.findActiveUserIds('academy-1', ['user-1']),
    ).resolves.toEqual([]);
  });
});
