import { AppException, ErrorCode } from '@repo/backend/errors';
import type { CourseStatus, Prisma } from '../prisma/generated/client';

type LockedCourse = { status: CourseStatus; price_cents: number | null };

/**
 * Makes the changes to one course wait for each other, so that positions, images and the
 * requirements to publish are always computed from what is saved.
 */
export async function lockCourse(
  tx: Prisma.TransactionClient,
  id: string,
): Promise<LockedCourse> {
  const [course] = await tx.$queryRaw<LockedCourse[]>`
    SELECT "status", "price_cents" FROM "courses"
    WHERE "id" = ${id} AND "deleted_at" IS NULL
    FOR UPDATE`;
  if (!course) throw new AppException(ErrorCode.COURSE_NOT_FOUND);
  return course;
}
