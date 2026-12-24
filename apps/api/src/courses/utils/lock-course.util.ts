import { AppException, ErrorCode } from '@repo/backend/errors';
import type { Prisma } from '@repo/db';

/**
 * Makes the changes to one course wait for each other, so that positions and images are
 * always computed from what is saved.
 */
export async function lockCourse(
  tx: Prisma.TransactionClient,
  id: string,
): Promise<void> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "courses"
    WHERE "id" = ${id} AND "deleted_at" IS NULL
    FOR UPDATE`;
  if (rows.length === 0) throw new AppException(ErrorCode.COURSE_NOT_FOUND);
}
