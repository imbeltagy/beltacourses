import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ApiModule } from '../api/api.module';
import { InternalFilesController } from './internal-files.controller';
import { MultipartUploadsController } from './multipart-uploads.controller';
import { MultipartUploadsProcessor } from './multipart-uploads.processor';
import { MultipartUploadsRepository } from './multipart-uploads.repository';
import { MultipartUploadsService } from './multipart-uploads.service';
import { S3Adapter } from './s3.adapter';
import { IDLE_UPLOADS_QUEUE, STORAGE_CLEANUP_QUEUE } from './storage.constants';
import { StorageController } from './storage.controller';
import { StorageProcessor } from './storage.processor';
import { StorageRepository } from './storage.repository';
import { StorageService } from './storage.service';

@Module({
  imports: [
    ApiModule,
    BullModule.registerQueue(
      { name: STORAGE_CLEANUP_QUEUE },
      { name: IDLE_UPLOADS_QUEUE },
    ),
  ],
  controllers: [
    StorageController,
    MultipartUploadsController,
    InternalFilesController,
  ],
  providers: [
    StorageService,
    StorageRepository,
    S3Adapter,
    StorageProcessor,
    MultipartUploadsService,
    MultipartUploadsRepository,
    MultipartUploadsProcessor,
  ],
})
export class StorageModule {}
