import type { PrismaService } from '@repo/backend/prisma';
import { ErrorCode } from '@repo/backend/errors';
import { CourseStatus } from '@repo/db';
import { CoursesRepository } from '../../../../src/courses/modules/course/courses.repository';
import { errorWith } from '../../../helpers/error-with';

describe('CoursesRepository.isPublished', () => {
  const $queryRaw = jest.fn();
  const repository = new CoursesRepository({
    client: { $queryRaw },
  } as unknown as PrismaService);
  const locked = new Error('could not obtain lock on row. Code: 55P03');

  beforeEach(() => $queryRaw.mockReset());

  it.each([
    [[{ status: CourseStatus.published }], true],
    [[{ status: CourseStatus.draft }], false],
    [[], false],
  ])('reads %j as %s', async (rows, published) => {
    $queryRaw.mockResolvedValue(rows);

    await expect(repository.isPublished('course-1')).resolves.toBe(published);
  });

  it('asks again while the course is locked', async () => {
    $queryRaw
      .mockRejectedValueOnce(locked)
      .mockResolvedValue([{ status: CourseStatus.published }]);

    await expect(repository.isPublished('course-1')).resolves.toBe(true);
    expect($queryRaw).toHaveBeenCalledTimes(2);
  });

  it('gives up with a conflict', async () => {
    $queryRaw.mockRejectedValue(locked);

    await expect(repository.isPublished('course-1')).rejects.toThrow(
      errorWith(ErrorCode.COURSE_STATUS_CONFLICT),
    );
    expect($queryRaw).toHaveBeenCalledTimes(5);
  });

  it('passes another database error on', async () => {
    $queryRaw.mockRejectedValue(new Error('down'));

    await expect(repository.isPublished('course-1')).rejects.toThrow('down');
  });
});
