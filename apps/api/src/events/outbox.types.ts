export type OutboxEvent = {
  id: string;
  name: string;
  payload: unknown;
  created_at: Date;
  processed_at: Date | null;
};

export type NewOutboxEvent = Pick<OutboxEvent, 'id' | 'name' | 'created_at'> & {
  payload: object;
};

type Waiting = {
  id?: string | { in: string[] };
  processed_at: null;
  name?: { startsWith: string };
  created_at?: { lt: Date };
};

/**
 * The `outbox_events` table of one module. Each has its own, so that an event is saved in the
 * transaction of its change. This is what the Prisma clients have in common.
 */
export type OutboxTable = {
  findMany(args: {
    where: Waiting;
    orderBy?: ({ created_at: 'asc' } | { id: 'asc' })[];
    take?: number;
    skip?: number;
  }): PromiseLike<OutboxEvent[]>;
  count(args: { where: Waiting }): PromiseLike<number>;
  updateMany(args: {
    where: Waiting;
    data: { processed_at: Date };
  }): PromiseLike<unknown>;
};

export type OutboxWriter = {
  outboxEvent: {
    createMany(args: { data: NewOutboxEvent[] }): PromiseLike<unknown>;
  };
};
