import type { PrismaService } from '@repo/backend/prisma';
import { UserRepository } from '../../../../src/iam/modules/user/user.repository';

describe('UserRepository', () => {
  let user: Record<'findMany' | 'count' | 'updateMany', jest.Mock>;
  let academyMember: Record<'findFirst' | 'updateMany', jest.Mock>;
  let $transaction: jest.Mock;
  let repository: UserRepository;

  beforeEach(() => {
    user = { findMany: jest.fn(), count: jest.fn(), updateMany: jest.fn() };
    academyMember = { findFirst: jest.fn(), updateMany: jest.fn() };
    $transaction = jest.fn();
    repository = new UserRepository({
      client: { user, academyMember, $transaction },
    } as unknown as PrismaService);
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

  it('softDelete ends the active memberships in the same transaction', async () => {
    user.updateMany.mockReturnValue('delete user');
    academyMember.updateMany.mockReturnValue('end memberships');
    $transaction.mockResolvedValue([{ count: 1 }, { count: 2 }]);

    await expect(repository.softDelete('user-1')).resolves.toBe(1);

    const data = { deleted_at: expect.any(Date) as Date };
    expect($transaction).toHaveBeenCalledWith([
      'delete user',
      'end memberships',
    ]);
    expect(user.updateMany).toHaveBeenCalledWith({
      where: { id: 'user-1', deleted_at: null },
      data,
    });
    expect(academyMember.updateMany).toHaveBeenCalledWith({
      where: { user_id: 'user-1', deleted_at: null },
      data,
    });
  });
});
