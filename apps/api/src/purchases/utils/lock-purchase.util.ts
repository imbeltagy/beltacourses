import type { Prisma } from '../prisma/generated/client';

/**
 * Makes everything that changes what a student has bought of one course wait for each
 * other. A row lock cannot: there may be no row yet.
 */
export async function lockPurchases(
  tx: Prisma.TransactionClient,
  student_id: string,
  course_id: string,
): Promise<void> {
  await tx.$executeRaw`
    SELECT pg_advisory_xact_lock(hashtextextended(${`${student_id}:${course_id}`}, 0))`;
}
