import type { OutboxEvent, OutboxTable } from './outbox.types';

/** Reads the outbox of one module. */
export class OutboxRepository {
  constructor(private readonly table: OutboxTable) {}

  findWaiting({
    take,
    skip,
  }: {
    take: number;
    skip: number;
  }): PromiseLike<OutboxEvent[]> {
    return this.table.findMany({
      where: { processed_at: null },
      orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
      take,
      skip,
    });
  }

  findWaitingByIds(ids: string[]): PromiseLike<OutboxEvent[]> {
    return this.table.findMany({
      where: { id: { in: ids }, processed_at: null },
    });
  }

  countWaiting(namePrefix: string, savedBefore: Date): PromiseLike<number> {
    return this.table.count({
      where: {
        processed_at: null,
        name: { startsWith: namePrefix },
        created_at: { lt: savedBefore },
      },
    });
  }

  async markProcessed(id: string): Promise<void> {
    await this.table.updateMany({
      where: { id, processed_at: null },
      data: { processed_at: new Date() },
    });
  }
}
