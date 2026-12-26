import type { Prisma } from '../prisma/generated/client';

/**
 * Locks the user's row until the transaction ends, so it cannot be deleted
 * meanwhile. False when the user is unknown or already deleted.
 */
export async function lockLiveUser(
  tx: Prisma.TransactionClient,
  id: string,
): Promise<boolean> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "users"
    WHERE "id" = ${id} AND "deleted_at" IS NULL
    FOR UPDATE`;
  return rows.length > 0;
}
