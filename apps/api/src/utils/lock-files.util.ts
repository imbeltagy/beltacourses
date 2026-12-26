/** A transaction of any module's Prisma client. */
export type RawTransaction = {
  $executeRaw(
    query: TemplateStringsArray,
    ...values: unknown[]
  ): PromiseLike<number>;
};

/** Holds the files until the transaction ends, so that "is it used" stays true. */
export async function lockFiles(
  tx: RawTransaction,
  ids: string[],
): Promise<void> {
  // The same order everywhere, so two transactions never wait for each other.
  for (const id of [...new Set(ids)].sort()) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${id}, 0))`;
  }
}
