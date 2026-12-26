import type { CoursesPrismaService } from '../../../../src/courses/prisma/courses-prisma.service';
import { CatalogueRepository } from '../../../../src/courses/modules/catalogue/catalogue.repository';

describe('CatalogueRepository', () => {
  const course = { findMany: jest.fn(), count: jest.fn(), groupBy: jest.fn() };
  const repository = new CatalogueRepository({
    client: {
      course,
      $transaction: (all: Promise<unknown>[]) => Promise.all(all),
    },
  } as unknown as CoursesPrismaService);

  beforeEach(() => jest.resetAllMocks());

  it('finds only published courses, with the wildcards of a search escaped', async () => {
    await repository.findCourses({
      page: 2,
      limit: 10,
      search: '50%_off',
      price_min: 100,
      published_from: '2026-01-01',
      published_to: '2026-01-31',
    });

    expect(course.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10,
        take: 10,
        include: {
          _count: { select: { lectures: true } },
          lectures: { where: { is_demo: true }, select: { id: true }, take: 1 },
        },
        orderBy: [{ published_at: 'desc' }, { id: 'desc' }],
        where: expect.objectContaining({
          status: 'published',
          deleted_at: null,
          price_cents: { gte: 100, lte: undefined },
          published_at: {
            gte: new Date('2026-01-01T00:00:00.000Z'),
            lt: new Date('2026-02-01T00:00:00.000Z'),
          },
          OR: [
            { title: { contains: '50\\%\\_off', mode: 'insensitive' } },
            { description: { contains: '50\\%\\_off', mode: 'insensitive' } },
          ],
        }) as object,
      }),
    );
  });

  it('counts per author and academy', async () => {
    course.groupBy.mockResolvedValue([
      { author_id: 'user-1', academy_id: 'academy-1', _count: { _all: 2 } },
    ]);

    await expect(repository.countByAuthor()).resolves.toEqual(
      new Map([['user-1', 2]]),
    );
    await expect(repository.countByAcademy('academy-1')).resolves.toEqual(
      new Map([['academy-1', 2]]),
    );
    await expect(repository.findAuthorIds('academy-1')).resolves.toEqual([
      'user-1',
    ]);
  });
});
