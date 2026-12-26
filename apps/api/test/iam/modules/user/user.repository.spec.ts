import { ErrorCode } from '@repo/backend/errors';
import type { IamPrismaService } from '../../../../src/iam/prisma/iam-prisma.service';
import { Role } from '../../../../src/iam/prisma/generated/client';
import { UserRepository } from '../../../../src/iam/modules/user/user.repository';
import { errorWith } from '../../../helpers/error-with';
import { invitationRow } from '../../../helpers/rows';

describe('UserRepository', () => {
  let user: Record<
    'createMany' | 'findMany' | 'count' | 'update' | 'updateMany',
    jest.Mock
  >;
  let academyMember: Record<'findFirst' | 'updateMany' | 'upsert', jest.Mock>;
  let academyInvitation: { updateMany: jest.Mock };
  let $queryRaw: jest.Mock;
  let $transaction: jest.Mock;
  let outboxEvent: { createMany: jest.Mock };
  let repository: UserRepository;

  beforeEach(() => {
    user = {
      createMany: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    };
    academyMember = {
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      upsert: jest.fn(),
    };
    academyInvitation = {
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    };
    $queryRaw = jest.fn().mockResolvedValue([{ id: 'user-1' }]);
    outboxEvent = { createMany: jest.fn() };
    $transaction = jest.fn((run: (tx: unknown) => unknown) =>
      run({ user, academyMember, academyInvitation, outboxEvent, $queryRaw }),
    );
    repository = new UserRepository({
      client: { user, academyMember, $transaction },
    } as unknown as IamPrismaService);
  });

  it('filters by an active membership of an academy', async () => {
    $transaction.mockResolvedValue([[], 0]);

    await repository.findMany({ page: 1, limit: 20, academy_id: 'academy-1' });

    expect(user.count).toHaveBeenCalledWith({
      where: {
        deleted_at: null,
        academy_memberships: {
          some: { academy_id: 'academy-1', deleted_at: null },
        },
      },
    });
  });

  it.each([
    [{ id: 'member-1' }, true],
    [null, false],
  ])('ownsAcademy: %j gives %s', async (row, expected) => {
    academyMember.findFirst.mockResolvedValue(row);

    await expect(repository.ownsAcademy('user-1')).resolves.toBe(expected);
    expect(academyMember.findFirst).toHaveBeenCalledWith({
      where: { user_id: 'user-1', role: 'owner', deleted_at: null },
      select: { id: true },
    });
  });

  describe('create', () => {
    const data = { email: 'a@b.co', name: 'New', role: Role.teacher };

    it('claims the email before writing the account', async () => {
      user.createMany.mockResolvedValue({ count: 1 });
      user.update.mockResolvedValue('created');

      await expect(repository.create(data, [])).resolves.toBe('created');
      expect(user.createMany).toHaveBeenCalledWith({
        data: { email: 'a@b.co', name: 'New' },
        skipDuplicates: true,
      });
      expect(user.update).toHaveBeenCalledWith({
        where: { email: 'a@b.co' },
        data,
        include: { group: true },
      });
    });

    it('writes nothing when the email was just taken', async () => {
      user.createMany.mockResolvedValue({ count: 0 });

      await expect(repository.create(data, [])).resolves.toBeNull();
      expect(user.update).not.toHaveBeenCalled();
    });
  });

  describe('createInvited', () => {
    const data = { email: 'new@beltacourses.com', name: 'New' };

    beforeEach(() => {
      user.createMany.mockResolvedValue({ count: 1 });
      user.updateMany.mockResolvedValue({ count: 1 });
      user.update.mockResolvedValue({ id: 'user-1' });
    });

    it.each([
      ['a new', undefined],
      ['a re-created', 'user-1'],
    ])('accepts the invitation as %s account', async (_, deletedId) => {
      await expect(
        repository.createInvited(data, [], invitationRow(), deletedId),
      ).resolves.toEqual({ id: 'user-1' });

      const claim = deletedId ? user.updateMany : user.createMany;
      expect(claim).toHaveBeenCalledTimes(1);
      expect(academyInvitation.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: 'accepted' } }),
      );
      expect(academyMember.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: {
            academy_id: 'academy-1',
            user_id: 'user-1',
            role: 'teacher',
          },
        }),
      );
      expect(academyInvitation.updateMany).toHaveBeenLastCalledWith({
        where: {
          academy_id: 'academy-1',
          email: invitationRow().email,
          status: 'pending',
        },
        data: { status: 'cancelled' },
      });
    });

    it('refuses an email that was just taken', async () => {
      user.createMany.mockResolvedValue({ count: 0 });

      await expect(
        repository.createInvited(data, [], invitationRow()),
      ).rejects.toThrow(errorWith(ErrorCode.EMAIL_ALREADY_EXISTS));
      expect(academyInvitation.updateMany).not.toHaveBeenCalled();
    });

    it('refuses an invitation that was just answered', async () => {
      academyInvitation.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        repository.createInvited(data, [], invitationRow()),
      ).rejects.toThrow(errorWith(ErrorCode.INVALID_INVITATION_TOKEN));
      expect(academyMember.upsert).not.toHaveBeenCalled();
    });
  });

  describe('changeRole', () => {
    it('claims the academy moderator before writing the profile', async () => {
      user.updateMany.mockResolvedValue({ count: 1 });
      user.update.mockResolvedValue('changed');
      const data = { role: Role.teacher, name: 'New' };

      await expect(repository.changeRole('user-1', data, [])).resolves.toBe(
        'changed',
      );
      expect(user.updateMany).toHaveBeenCalledWith({
        where: { id: 'user-1', role: 'academy_moderator', deleted_at: null },
        data: { role: 'teacher' },
      });
      expect(user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data,
        include: { group: true },
      });
    });

    it('writes nothing when the role was already changed', async () => {
      user.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        repository.changeRole('user-1', { role: Role.teacher }, []),
      ).resolves.toBeNull();
      expect(user.update).not.toHaveBeenCalled();
    });
  });

  describe('restore', () => {
    it('claims the deleted row before writing the new account', async () => {
      user.updateMany.mockResolvedValue({ count: 1 });
      user.update.mockResolvedValue('restored');

      await expect(
        repository.restore('user-1', { name: 'New' }, []),
      ).resolves.toBe('restored');
      expect(user.updateMany).toHaveBeenCalledWith({
        where: { id: 'user-1', deleted_at: { not: null } },
        data: { deleted_at: null, group_id: null },
      });
      expect(user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { name: 'New' },
        include: { group: true },
      });
    });

    it('writes nothing when the account is live again', async () => {
      user.updateMany.mockResolvedValue({ count: 0 });

      await expect(repository.restore('user-1', {}, [])).resolves.toBeNull();
      expect(user.update).not.toHaveBeenCalled();
    });
  });

  describe('softDelete', () => {
    it('ends the active memberships of a user who owns no academy', async () => {
      user.updateMany.mockResolvedValue({ count: 1 });

      await expect(repository.softDelete('user-1')).resolves.toBe(1);

      const data = { deleted_at: expect.any(Date) as Date };
      expect(user.updateMany).toHaveBeenCalledWith({
        where: {
          id: 'user-1',
          academy_memberships: { none: { role: 'owner', deleted_at: null } },
        },
        data,
      });
      expect(academyMember.updateMany).toHaveBeenCalledWith({
        where: { user_id: 'user-1', deleted_at: null },
        data,
      });
      expect(outboxEvent.createMany).toHaveBeenCalledWith({
        data: [
          {
            id: expect.any(String) as string,
            name: 'user.deleted',
            payload: { user_id: 'user-1' },
            created_at: expect.any(Date) as Date,
          },
        ],
      });
    });

    it('keeps the memberships of an academy owner', async () => {
      user.updateMany.mockResolvedValue({ count: 0 });

      await expect(repository.softDelete('user-1')).resolves.toBe(0);
      expect(academyMember.updateMany).not.toHaveBeenCalled();
    });

    it('changes nothing for an unknown or deleted user', async () => {
      $queryRaw.mockResolvedValue([]);

      await expect(repository.softDelete('user-1')).resolves.toBe(0);
      expect(user.updateMany).not.toHaveBeenCalled();
    });
  });

  it('leaves deleted users out of the names', async () => {
    await repository.findNames(['user-1']);

    expect(user.findMany).toHaveBeenCalledWith({
      where: { id: { in: ['user-1'] }, deleted_at: null },
      select: { id: true, name: true },
    });
  });
});
