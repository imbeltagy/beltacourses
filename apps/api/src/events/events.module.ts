import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { OUTBOX_QUEUE } from './events.constants';
import { OutboxProcessor } from './outbox.processor';
import { OutboxRepository } from './outbox.repository';
import { OutboxService } from './outbox.service';

@Module({
  imports: [
    BullModule.registerQueue({ name: OUTBOX_QUEUE }),
    BullBoardModule.forFeature({ name: OUTBOX_QUEUE, adapter: BullMQAdapter }),
  ],
  providers: [OutboxService, OutboxRepository, OutboxProcessor],
  exports: [OutboxService],
})
export class EventsModule {}
