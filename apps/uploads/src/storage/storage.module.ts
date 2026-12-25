import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ApiModule } from '../api/api.module';
import { InternalFilesController } from './internal-files.controller';
import { S3Adapter } from './s3.adapter';
import { STORAGE_CLEANUP_QUEUE } from './storage.constants';
import { StorageController } from './storage.controller';
import { StorageProcessor } from './storage.processor';
import { StorageRepository } from './storage.repository';
import { StorageService } from './storage.service';

@Module({
  imports: [
    ApiModule,
    BullModule.registerQueue({ name: STORAGE_CLEANUP_QUEUE }),
  ],
  controllers: [StorageController, InternalFilesController],
  providers: [StorageService, StorageRepository, S3Adapter, StorageProcessor],
})
export class StorageModule {}
