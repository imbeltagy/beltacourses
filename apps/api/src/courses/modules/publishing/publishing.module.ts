import { Module } from '@nestjs/common';
import { AcademiesModule } from '../../../academies/academies.module';
import { EventsModule } from '../../../events/events.module';
import { PublishingEventsHandler } from './publishing-events.handler';
import { PublishingRepository } from './publishing.repository';
import { PublishingService } from './publishing.service';

@Module({
  imports: [AcademiesModule, EventsModule],
  providers: [PublishingService, PublishingRepository, PublishingEventsHandler],
  exports: [PublishingService],
})
export class PublishingModule {}
