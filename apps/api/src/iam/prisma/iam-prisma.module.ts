import { Global, Module } from '@nestjs/common';
import { EventsModule } from '../../events/events.module';
import { OutboxRepository } from '../../events/outbox.repository';
import { OutboxService } from '../../events/outbox.service';
import { IamPrismaService } from './iam-prisma.service';

@Global()
@Module({
  imports: [EventsModule],
  providers: [IamPrismaService],
  exports: [IamPrismaService],
})
export class IamPrismaModule {
  constructor(outbox: OutboxService, prisma: IamPrismaService) {
    outbox.addSource(new OutboxRepository(prisma.client.outboxEvent));
  }
}
