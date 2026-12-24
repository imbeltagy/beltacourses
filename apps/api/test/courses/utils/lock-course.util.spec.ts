import { ErrorCode } from '@repo/backend/errors';
import type { Prisma } from '@repo/db';
import { lockCourse } from '../../../src/courses/utils/lock-course.util';
import { errorWith } from '../../helpers/error-with';

describe('lockCourse', () => {
  const txWith = (rows: object[]) =>
    ({
      $queryRaw: jest.fn().mockResolvedValue(rows),
    }) as unknown as Prisma.TransactionClient;

  it('passes for a live course', async () => {
    await expect(
      lockCourse(txWith([{ id: 'course-1' }]), 'course-1'),
    ).resolves.toBeUndefined();
  });

  it('throws for a course that was just deleted', async () => {
    await expect(lockCourse(txWith([]), 'course-1')).rejects.toThrow(
      errorWith(ErrorCode.COURSE_NOT_FOUND),
    );
  });
});
