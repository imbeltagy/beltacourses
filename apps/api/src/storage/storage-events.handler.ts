import { Injectable } from '@nestjs/common';
import { OutboxService } from '../events/outbox.service';
import { UploadsAdapter } from './uploads.adapter';

/** Tells the upload service what is used. A failed call is retried. */
@Injectable()
export class StorageEventsHandler {
  constructor(outbox: OutboxService, uploads: UploadsAdapter) {
    outbox.on('files.linked', ({ file_ids, sole_use }, at) =>
      uploads.link(file_ids, at, sole_use ?? false),
    );
    outbox.on('files.released', ({ file_ids }, at) =>
      uploads.release(file_ids, at),
    );
  }
}
