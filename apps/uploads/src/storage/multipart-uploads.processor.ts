import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, OnModuleInit } from '@nestjs/common';
import { Queue } from 'bullmq';
import { MultipartUploadsService } from './multipart-uploads.service';
import {
  IDLE_UPLOADS_CRON,
  IDLE_UPLOADS_QUEUE,
  IDLE_UPLOADS_SCHEDULER_ID,
} from './storage.constants';

@Processor(IDLE_UPLOADS_QUEUE)
export class MultipartUploadsProcessor
  extends WorkerHost
  implements OnModuleInit
{
  private readonly logger = new Logger(MultipartUploadsProcessor.name);

  constructor(
    @InjectQueue(IDLE_UPLOADS_QUEUE) private readonly queue: Queue,
    private readonly uploads: MultipartUploadsService,
  ) {
    super();
  }

  async onModuleInit(): Promise<void> {
    await this.queue.upsertJobScheduler(
      IDLE_UPLOADS_SCHEDULER_ID,
      { pattern: IDLE_UPLOADS_CRON },
      { name: 'discard-idle' },
    );
  }

  async process(): Promise<{ removed: number; failed: number }> {
    const result = await this.uploads.discardIdle();
    this.logger.log(
      `Discarded ${result.removed} idle upload(s), ${result.failed} failed`,
    );
    return result;
  }
}
