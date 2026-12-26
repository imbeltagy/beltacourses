import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  OUTBOX_DELIVERY_ATTEMPTS,
  OUTBOX_PAGE_SIZE,
  OUTBOX_QUEUE,
  OUTBOX_RETRY_DELAY,
} from './events.constants';
import type { EventHandler, EventName } from './events.types';
import type { OutboxRepository } from './outbox.repository';
import type { OutboxEvent } from './outbox.types';

type AnyHandler = (payload: unknown, occurredAt: Date) => Promise<void>;

@Injectable()
export class OutboxService {
  private readonly logger = new Logger(OutboxService.name);
  private readonly handlers = new Map<string, AnyHandler[]>();

  private readonly outboxes: OutboxRepository[] = [];

  constructor(@InjectQueue(OUTBOX_QUEUE) private readonly queue: Queue) {}

  /** For a module that saves events. Call it from a constructor, as `on`. */
  addSource(outbox: OutboxRepository): void {
    this.outboxes.push(outbox);
  }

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

  /**
   * `deliver` for a change the caller must see in the next request: waits for the handlers of
   * these events only. Never throws, what fails here is retried by the queue.
   */
  async deliverNow(ids: string[]): Promise<void> {
    const failed = await this.sumOutboxes(async (outbox) => {
      let failures = 0;
      for (const event of await outbox.findWaitingByIds(ids)) {
        if (!(await this.process(outbox, event))) failures += 1;
      }
      return failures;
    });
    if (failed > 0) this.deliver();
  }

  /** Hands every waiting event to its handlers. A failed one keeps waiting and is counted. */
  processWaiting(): Promise<number> {
    return this.sumOutboxes((outbox) => this.processOutbox(outbox));
  }

  /** An outbox that cannot be read counts as one failure, and does not stop the others. */
  private async sumOutboxes(
    countFailures: (outbox: OutboxRepository) => Promise<number>,
  ): Promise<number> {
    let failed = 0;
    for (const outbox of this.outboxes) {
      try {
        failed += await countFailures(outbox);
      } catch (error) {
        this.logger.error(`Could not read an outbox: ${String(error)}`);
        failed += 1;
      }
    }
    return failed;
  }

  private async processOutbox(outbox: OutboxRepository): Promise<number> {
    let failed = 0;

    for (;;) {
      const page = await outbox.findWaiting({
        take: OUTBOX_PAGE_SIZE,
        skip: failed,
      });
      if (page.length === 0) return failed;

      for (const event of page) {
        if (!(await this.process(outbox, event))) failed += 1;
      }
    }
  }

  /**
   * `processWaiting`, then how many events of one kind still wait, such as `files.`. An event
   * saved after the call is not counted.
   */
  async processAndCount(namePrefix: string): Promise<number> {
    const startedAt = new Date();
    await this.processWaiting();
    const counts = await Promise.all(
      this.outboxes.map((outbox) => outbox.countWaiting(namePrefix, startedAt)),
    );
    return counts.reduce((total, count) => total + count, 0);
  }

  private async process(
    outbox: OutboxRepository,
    event: OutboxEvent,
  ): Promise<boolean> {
    try {
      for (const handler of this.handlers.get(event.name) ?? []) {
        await handler(event.payload, event.created_at);
      }
      await outbox.markProcessed(event.id);
      return true;
    } catch (error) {
      this.logger.error(`Event ${event.name} ${event.id} failed`, error);
      return false;
    }
  }
}
