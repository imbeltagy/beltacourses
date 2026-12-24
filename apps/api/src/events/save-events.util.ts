import type { Prisma } from '@repo/db';
import type { AppEvent } from './events.types';

/**
 * Saves events with the change they report. Call `OutboxService.deliver()` after the commit.
 */
export async function saveEvents(
  tx: Prisma.TransactionClient,
  events: AppEvent[],
): Promise<void> {
  // The database default is the start of the transaction, before any lock was waited for.
  const created_at = new Date();
  await tx.outboxEvent.createMany({
    data: events.map(({ name, payload }) => ({ name, payload, created_at })),
  });
}
