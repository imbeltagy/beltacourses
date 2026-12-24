import { Injectable } from '@nestjs/common';
import { OutboxService } from '../../../events/outbox.service';
import { PublishingRepository } from './publishing.repository';

@Injectable()
export class PublishingEventsHandler {
  constructor(outbox: OutboxService, repository: PublishingRepository) {
    outbox.on('user.deleted', ({ user_id }, at) =>
      repository.closeOwnCourses(user_id, at),
    );
  }
}
