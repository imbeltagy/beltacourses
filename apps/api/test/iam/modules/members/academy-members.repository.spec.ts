import type { IamPrismaService } from '../../../../src/iam/prisma/iam-prisma.service';
import { AcademyMembersRepository } from '../../../../src/iam/modules/members/academy-members.repository';

describe('AcademyMembersRepository', () => {
  let academyMember: Record<
    'findMany' | 'count' | 'findFirst' | 'updateMany',
    jest.Mock
  >;
  let repository: AcademyMembersRepository;

  beforeEach(() => {
    academyMember = {
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    };
    repository = new AcademyMembersRepository({
      client: {
        academyMember,
        $transaction: jest.fn(() => Promise.resolve([[], 0])),
      },
    } as unknown as IamPrismaService);
  });

  it.each([
    [undefined, {}],
    ['active', { deleted_at: null }],
    ['left', { deleted_at: { not: null } }],
  ] as const)('filters by status %s', async (status, expected) => {
    await repository.findMany('academy-1', { page: 1, limit: 20, status });

    expect(academyMember.count).toHaveBeenCalledWith({
      where: { academy_id: 'academy-1', ...expected },
    });
  });

  it('searches the name and email within one academy', async () => {
    await repository.findMany('academy-1', {
      page: 2,
      limit: 5,
      search: 'jane',
      role: 'teacher',
    });

    const match = { contains: 'jane', mode: 'insensitive' };
    expect(academyMember.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          academy_id: 'academy-1',
          role: 'teacher',
          user: { OR: [{ name: match }, { email: match }] },
        },
        skip: 5,
        take: 5,
      }),
    );
  });

  it('ends a membership once', async () => {
    await expect(repository.end('member-1')).resolves.toBe(1);
    expect(academyMember.updateMany).toHaveBeenCalledWith({
      where: { id: 'member-1', deleted_at: null },
      data: { deleted_at: expect.any(Date) as Date },
    });
  });
});
