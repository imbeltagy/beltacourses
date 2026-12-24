import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, OnModuleInit } from '@nestjs/common';
import { Queue } from 'bullmq';
import { ApiAdapter } from '../api/api.adapter';
import { StorageRepository } from './storage.repository';
import { S3Adapter } from './s3.adapter';
import {
  PURGE_GRACE_MS,
  STORAGE_CLEANUP_CRON,
  STORAGE_CLEANUP_PAGE_SIZE,
  STORAGE_CLEANUP_QUEUE,
  STORAGE_CLEANUP_SCHEDULER_ID,
  UNLINKED_FILE_TTL_DAYS,
} from './storage.constants';

const DAY_MS = 24 * 60 * 60 * 1000;

@Processor(STORAGE_CLEANUP_QUEUE)
export class StorageProcessor extends WorkerHost implements OnModuleInit {
  private readonly logger = new Logger(StorageProcessor.name);

  constructor(
    @InjectQueue(STORAGE_CLEANUP_QUEUE) private readonly queue: Queue,
    private readonly repository: StorageRepository,
    private readonly s3: S3Adapter,
    private readonly api: ApiAdapter,
  ) {
    super();
  }

  /** upsertJobScheduler is idempotent — safe on every boot and every replica. */
  async onModuleInit(): Promise<void> {
    await this.queue.upsertJobScheduler(
      STORAGE_CLEANUP_SCHEDULER_ID,
      { pattern: STORAGE_CLEANUP_CRON },
      { name: 'cleanup' },
    );
  }

  /**
   * The order matters. Waiting links are delivered before anything is removed, and what
   * runs out of time now is only removed by the next run.
   */
  async process(): Promise<{ removed: number; failed: number }> {
    // Fails the run when the API cannot say that every link has arrived.
    try {
      await this.api.deliverWaitingEvents();
    } catch (error) {
      this.logger.error(
        `Storage cleanup skipped, nothing removed: ${String(error)}`,
      );
      throw error;
    }

    const result = await this.purge(new Date(Date.now() - PURGE_GRACE_MS));
    await this.repository.softDeleteUnlinked(
      new Date(Date.now() - UNLINKED_FILE_TTL_DAYS * DAY_MS),
    );

    this.logger.log(
      `Storage cleanup removed ${result.removed} file(s), ${result.failed} failed`,
    );
    return result;
  }

  /** A file that fails stays claimed, and the next run tries it again. */
  private async purge(
    deletedBefore: Date,
  ): Promise<{ removed: number; failed: number }> {
    let removed = 0;
    let failed = 0;

    for (;;) {
      const page = await this.repository.findSoftDeleted({
        deletedBefore,
        take: STORAGE_CLEANUP_PAGE_SIZE,
        skip: failed,
      });
      if (page.length === 0) break;

      let failedInPage = 0;
      for (const file of page) {
        try {
          if (!(await this.repository.claimForPurge(file.id, deletedBefore))) {
            continue;
          }
          await this.s3.delete(file.key);
          await this.repository.hardDelete(file.id);
          removed += 1;
        } catch (error) {
          failedInPage += 1;
          this.logger.error(`Failed to clean up file ${file.id}`, error);
        }
      }

      failed += failedInPage;
      // Stops a run in which nothing works instead of going through the whole backlog.
      if (failedInPage === page.length) break;
    }

    return { removed, failed };
  }
}
