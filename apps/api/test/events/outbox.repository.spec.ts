import type { PrismaService } from '@repo/backend/prisma';
import { OutboxRepository } from '../../src/events/outbox.repository';

describe('OutboxRepository', () => {
  const outboxEvent = {
    findMany: jest.fn(),
    updateMany: jest.fn(),
    count: jest.fn(),
  };
  const repository = new OutboxRepository({
    client: { outboxEvent },
  } as unknown as PrismaService);

  it('reads the waiting events, oldest first', async () => {
    await repository.findWaiting({ take: 100, skip: 2 });

    expect(outboxEvent.findMany).toHaveBeenCalledWith({
      where: { processed_at: null },
      orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
      take: 100,
      skip: 2,
    });
  });

  it('never moves the time an event was processed', async () => {
    await repository.markProcessed('event-1');

    expect(outboxEvent.updateMany).toHaveBeenCalledWith({
      where: { id: 'event-1', processed_at: null },
      data: { processed_at: expect.any(Date) as Date },
    });
  });

  it('counts the waiting events of one kind saved before a time', async () => {
    const before = new Date();

    await repository.countWaiting('files.', before);

    expect(outboxEvent.count).toHaveBeenCalledWith({
      where: {
        processed_at: null,
        name: { startsWith: 'files.' },
        created_at: { lt: before },
      },
    });
  });
});
