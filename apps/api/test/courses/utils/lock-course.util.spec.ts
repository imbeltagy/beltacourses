import { ErrorCode } from '@repo/backend/errors';
import type { Prisma } from '../../../src/courses/prisma/generated/client';
import { lockCourse } from '../../../src/courses/utils/lock-course.util';
import { errorWith } from '../../helpers/error-with';

describe('lockCourse', () => {
  const txWith = (rows: object[]) =>
    ({
      $queryRaw: jest.fn().mockResolvedValue(rows),
    }) as unknown as Prisma.TransactionClient;

  it('gives the status and price of a live course', async () => {
    const course = { status: 'draft', price_cents: null };

    await expect(lockCourse(txWith([course]), 'course-1')).resolves.toBe(
      course,
    );
  });

  it('throws for a course that was just deleted', async () => {
    await expect(lockCourse(txWith([]), 'course-1')).rejects.toThrow(
      errorWith(ErrorCode.COURSE_NOT_FOUND),
    );
  });
});
