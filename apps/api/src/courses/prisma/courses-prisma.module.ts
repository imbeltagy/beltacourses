import { Global, Module } from '@nestjs/common';
import { EventsModule } from '../../events/events.module';
import { OutboxRepository } from '../../events/outbox.repository';
import { OutboxService } from '../../events/outbox.service';
import { CoursesPrismaService } from './courses-prisma.service';

@Global()
@Module({
  imports: [EventsModule],
  providers: [CoursesPrismaService],
  exports: [CoursesPrismaService],
})
export class CoursesPrismaModule {
  constructor(outbox: OutboxService, prisma: CoursesPrismaService) {
    outbox.addSource(new OutboxRepository(prisma.client.outboxEvent));
  }
}
