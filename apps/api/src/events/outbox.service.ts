import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import type { OutboxEvent } from '@repo/db';
import { Queue } from 'bullmq';
import {
  OUTBOX_DELIVERY_ATTEMPTS,
  OUTBOX_PAGE_SIZE,
  OUTBOX_QUEUE,
  OUTBOX_RETRY_DELAY,
} from './events.constants';
import type { EventHandler, EventName } from './events.types';
import { OutboxRepository } from './outbox.repository';

type AnyHandler = (payload: unknown, occurredAt: Date) => Promise<void>;

@Injectable()
export class OutboxService {
  private readonly logger = new Logger(OutboxService.name);
  private readonly handlers = new Map<string, AnyHandler[]>();

  constructor(
    @InjectQueue(OUTBOX_QUEUE) private readonly queue: Queue,
    private readonly repository: OutboxRepository,
  ) {}

  /**
   * Call it from a constructor: the worker starts after every constructor has run, and an
   * event without a handler counts as processed.
   */
  on<N extends EventName>(name: N, handler: EventHandler<N>): void {
    const registered = this.handlers.get(name) ?? [];
    this.handlers.set(name, [...registered, handler as AnyHandler]);
  }

  /** Never throws and never waits: the repeatable job delivers what this one could not. */
  deliver(): void {
    this.queue
      .add('deliver', null, {
        attempts: OUTBOX_DELIVERY_ATTEMPTS,
        backoff: { type: 'exponential', delay: OUTBOX_RETRY_DELAY },
        removeOnComplete: true,
        removeOnFail: true,
      })
      .catch((error: unknown) =>
        this.logger.error(`Could not queue the delivery: ${String(error)}`),
      );
  }

  /** Hands every waiting event to its handlers. A failed one keeps waiting. */
  async processWaiting(): Promise<{ processed: number; failed: number }> {
    let processed = 0;
    let failed = 0;

    for (;;) {
      const page = await this.repository.findWaiting({
        take: OUTBOX_PAGE_SIZE,
        skip: failed,
      });
      if (page.length === 0) break;

      for (const event of page) {
        if (await this.process(event)) processed += 1;
        else failed += 1;
      }
    }

    return { processed, failed };
  }

  private async process(event: OutboxEvent): Promise<boolean> {
    try {
      for (const handler of this.handlers.get(event.name) ?? []) {
        await handler(event.payload, event.created_at);
      }
      await this.repository.markProcessed(event.id);
      return true;
    } catch (error) {
      this.logger.error(`Event ${event.name} ${event.id} failed`, error);
      return false;
    }
  }
}
