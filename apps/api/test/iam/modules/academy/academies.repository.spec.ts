import { ErrorCode } from '@repo/backend/errors';
import { errorWith } from '../../../helpers/error-with';
import type { IamPrismaService } from '../../../../src/iam/prisma/iam-prisma.service';
import { AcademiesRepository } from '../../../../src/iam/modules/academy/academies.repository';
import { academyRow } from '../../../helpers/rows';

describe('AcademiesRepository', () => {
  let academy: Record<'create' | 'findMany' | 'count', jest.Mock>;
  let $queryRaw: jest.Mock;
  let repository: AcademiesRepository;

  beforeEach(() => {
    academy = { create: jest.fn(), findMany: jest.fn(), count: jest.fn() };
    $queryRaw = jest.fn().mockResolvedValue([{ id: 'user-1' }]);
    repository = new AcademiesRepository({
      client: {
        academy,
        $transaction: jest.fn((work: unknown) =>
          typeof work === 'function'
            ? (work as (tx: unknown) => unknown)({
                academy,
                $queryRaw,
                $executeRaw: jest.fn(),
                outboxEvent: { createMany: jest.fn() },
              })
            : Promise.resolve([[academyRow()], 1]),
        ),
      },
    } as unknown as IamPrismaService);
  });

  it('creates the academy with its owner in one write', async () => {
    await repository.create('user-1', { name: 'A' }, []);

    expect(academy.create).toHaveBeenCalledWith({
      data: {
        name: 'A',
        members: { create: { user_id: 'user-1', role: 'owner' } },
      },
    });
  });

  it('refuses a logo another academy holds', async () => {
    academy.count.mockResolvedValue(2);

    await expect(
      repository.create('user-1', { name: 'A', logo_id: 'f' }, []),
    ).rejects.toThrow(errorWith(ErrorCode.FILE_ALREADY_USED));
    expect(academy.count).toHaveBeenCalledWith({ where: { logo_id: 'f' } });
  });

  it('creates nothing for a deleted owner', async () => {
    $queryRaw.mockResolvedValue([]);

    await expect(
      repository.create('user-1', { name: 'A' }, []),
    ).resolves.toBeNull();
    expect(academy.create).not.toHaveBeenCalled();
  });

  it('searches the name and pages', async () => {
    await expect(
      repository.findMany({ page: 3, limit: 10, search: 'bel' }),
    ).resolves.toEqual({ items: [academyRow()], total: 1 });

    const where = { name: { contains: 'bel', mode: 'insensitive' } };
    expect(academy.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where, skip: 20, take: 10 }),
    );
    expect(academy.count).toHaveBeenCalledWith({ where });
  });

  it('reads only the names it was asked for', async () => {
    await repository.findNames(['academy-1']);

    expect(academy.findMany).toHaveBeenCalledWith({
      where: { id: { in: ['academy-1'] } },
      select: { id: true, name: true },
    });
  });
});
