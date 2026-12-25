import type { Prisma } from '@repo/db';

/** Holds the files until the transaction ends, so that "is it used" stays true. */
export async function lockFiles(
  tx: Prisma.TransactionClient,
  ids: string[],
): Promise<void> {
  // The same order everywhere, so two transactions never wait for each other.
  for (const id of [...new Set(ids)].sort()) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${id}, 0))`;
  }
}
