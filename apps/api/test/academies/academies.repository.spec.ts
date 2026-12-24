import type { PrismaService } from '@repo/backend/prisma';
import { AcademiesRepository } from '../../src/academies/academies.repository';
import { academyRow } from '../helpers/rows';

describe('AcademiesRepository', () => {
  let academy: Record<'create' | 'findMany' | 'count', jest.Mock>;
  let repository: AcademiesRepository;

  beforeEach(() => {
    academy = { create: jest.fn(), findMany: jest.fn(), count: jest.fn() };
    repository = new AcademiesRepository({
      client: {
        academy,
        $transaction: jest.fn(() => Promise.resolve([[academyRow()], 1])),
      },
    } as unknown as PrismaService);
  });

  it('creates the academy with its owner in one write', async () => {
    await repository.create('user-1', { name: 'A' });

    expect(academy.create).toHaveBeenCalledWith({
      data: {
        name: 'A',
        members: { create: { user_id: 'user-1', role: 'owner' } },
      },
      include: { logo: true },
    });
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
});
