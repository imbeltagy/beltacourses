import { Logger } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { MultipartUploadsProcessor } from '../../src/storage/multipart-uploads.processor';
import type { MultipartUploadsService } from '../../src/storage/multipart-uploads.service';

describe('MultipartUploadsProcessor', () => {
  const queue = { upsertJobScheduler: jest.fn() };
  const uploads = { discardIdle: jest.fn() };
  const processor = new MultipartUploadsProcessor(
    queue as unknown as Queue,
    uploads as unknown as MultipartUploadsService,
  );

  it('runs every hour, under a stable id', async () => {
    await processor.onModuleInit();

    expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
      'idle-uploads-hourly',
      { pattern: '0 * * * *' },
      { name: 'discard-idle' },
    );
  });

  it('reports what it discarded', async () => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    uploads.discardIdle.mockResolvedValue({ removed: 2, failed: 0 });

    await expect(processor.process()).resolves.toEqual({
      removed: 2,
      failed: 0,
    });
  });
});
