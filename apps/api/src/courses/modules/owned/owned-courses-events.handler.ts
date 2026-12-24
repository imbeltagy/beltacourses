import { Injectable } from '@nestjs/common';
import { OutboxService } from '../../../events/outbox.service';
import { OwnedCoursesRepository } from './owned-courses.repository';

@Injectable()
export class OwnedCoursesEventsHandler {
  constructor(outbox: OutboxService, repository: OwnedCoursesRepository) {
    outbox.on('purchase.completed', (purchase) => repository.grant(purchase));
    outbox.on('purchase.refunded', (purchase) => repository.revoke(purchase));
  }
}
