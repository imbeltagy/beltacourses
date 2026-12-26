import type { Prisma } from '../prisma/generated/client';

// A function, not a provider: the access resolver needs it too.

/** Bought and not refunded. */
export async function isCourseOwned(
  client: Prisma.TransactionClient,
  user_id: string,
  course_id: string,
): Promise<boolean> {
  const owned = await client.ownedCourse.findFirst({
    where: { user_id, course_id, revoked_at: null },
    select: { purchase_id: true },
  });
  return owned !== null;
}
