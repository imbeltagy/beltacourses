import type { Queue } from 'bullmq';
import { OutboxProcessor } from '../../src/events/outbox.processor';
import type { OutboxService } from '../../src/events/outbox.service';

describe('OutboxProcessor', () => {
  const queue = { upsertJobScheduler: jest.fn() };
  const outbox = { processWaiting: jest.fn() };
  const processor = new OutboxProcessor(
    queue as unknown as Queue,
    outbox as unknown as OutboxService,
  );

  it('sweeps every minute under a stable id', async () => {
    await processor.onModuleInit();

    expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
      'outbox-sweep',
      { pattern: '* * * * *' },
      expect.objectContaining({ name: 'sweep' }),
    );
  });

  it('succeeds when nothing failed', async () => {
    outbox.processWaiting.mockResolvedValue({ processed: 2, failed: 0 });

    await expect(processor.process()).resolves.toBeUndefined();
  });

  it('fails the job when an event failed, so it is retried', async () => {
    outbox.processWaiting.mockResolvedValue({ processed: 1, failed: 1 });

    await expect(processor.process()).rejects.toThrow('1 event(s)');
  });
});
