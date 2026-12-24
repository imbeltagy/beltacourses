import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { OnModuleInit } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  OUTBOX_QUEUE,
  OUTBOX_SWEEP_CRON,
  OUTBOX_SWEEP_SCHEDULER_ID,
} from './events.constants';
import { OutboxService } from './outbox.service';

@Processor(OUTBOX_QUEUE)
export class OutboxProcessor extends WorkerHost implements OnModuleInit {
  constructor(
    @InjectQueue(OUTBOX_QUEUE) private readonly queue: Queue,
    private readonly outbox: OutboxService,
  ) {
    super();
  }

  async onModuleInit(): Promise<void> {
    await this.queue.upsertJobScheduler(
      OUTBOX_SWEEP_SCHEDULER_ID,
      { pattern: OUTBOX_SWEEP_CRON },
      {
        name: 'sweep',
        opts: { removeOnComplete: true, removeOnFail: true },
      },
    );
  }

  /** Throws when an event failed, so BullMQ runs the job again. */
  async process(): Promise<void> {
    const { failed } = await this.outbox.processWaiting();
    if (failed > 0) throw new Error(`${failed} event(s) could not be handled`);
  }
}
