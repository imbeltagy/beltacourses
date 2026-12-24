import { Injectable } from '@nestjs/common';
import { OutboxService } from '../events/outbox.service';
import { StorageRepository } from './storage.repository';

@Injectable()
export class StorageEventsHandler {
  constructor(outbox: OutboxService, repository: StorageRepository) {
    outbox.on('files.linked', ({ file_ids }, at) =>
      repository.link(file_ids, at),
    );
    outbox.on('files.released', ({ file_ids }, at) =>
      repository.release(file_ids, at),
    );
  }
}
