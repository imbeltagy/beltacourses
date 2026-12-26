import { Global, Module } from '@nestjs/common';
import { EventsModule } from '../../events/events.module';
import { OutboxRepository } from '../../events/outbox.repository';
import { OutboxService } from '../../events/outbox.service';
import { PurchasesPrismaService } from './purchases-prisma.service';

@Global()
@Module({
  imports: [EventsModule],
  providers: [PurchasesPrismaService],
  exports: [PurchasesPrismaService],
})
export class PurchasesPrismaModule {
  constructor(outbox: OutboxService, prisma: PurchasesPrismaService) {
    outbox.addSource(new OutboxRepository(prisma.client.outboxEvent));
  }
}
