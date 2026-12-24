import { randomUUID } from 'node:crypto';
import type { Prisma } from '@repo/db';
import type { AppEvent } from './events.types';

/**
 * Saves events with the change they report, and gives their ids. Call `OutboxService.deliver()`
 * or `deliverNow(ids)` after the commit.
 */
export async function saveEvents(
  tx: Prisma.TransactionClient,
  events: AppEvent[],
): Promise<string[]> {
  // The database default is the start of the transaction, before any lock was waited for.
  const created_at = new Date();
  const rows = events.map(({ name, payload }) => ({
    id: randomUUID(),
    name,
    payload,
    created_at,
  }));
  await tx.outboxEvent.createMany({ data: rows });
  return rows.map((row) => row.id);
}
