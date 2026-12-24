/** BullMQ queue that delivers the events saved in `outbox_events`. */
export const OUTBOX_QUEUE = 'outbox';

/** Repeatable job that picks up what was missed: every minute. */
export const OUTBOX_SWEEP_SCHEDULER_ID = 'outbox-sweep';
export const OUTBOX_SWEEP_CRON = '* * * * *';

export const OUTBOX_PAGE_SIZE = 100;

export const OUTBOX_DELIVERY_ATTEMPTS = 4;
export const OUTBOX_RETRY_DELAY = 1000; // In milliseconds, doubled on each retry
