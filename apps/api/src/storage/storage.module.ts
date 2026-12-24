import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module';
import { ApiAppTokens } from './app-tokens';
import { UploadsAppGuard } from './guards/uploads-app.guard';
import { StorageEventsHandler } from './storage-events.handler';
import { InternalEventsController } from './internal-events.controller';
import { StorageFacade } from './storage.facade';
import { UploadsAdapter } from './uploads.adapter';

@Module({
  imports: [EventsModule],
  controllers: [InternalEventsController],
  providers: [
    StorageFacade,
    StorageEventsHandler,
    UploadsAdapter,
    ApiAppTokens,
    UploadsAppGuard,
  ],
  exports: [StorageFacade],
})
export class StorageModule {}
