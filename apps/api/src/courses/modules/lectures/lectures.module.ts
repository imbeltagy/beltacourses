import { Module } from '@nestjs/common';
import { EventsModule } from '../../../events/events.module';
import { StorageModule } from '../../../storage/storage.module';
import { CourseFilesModule } from '../files/course-files.module';
import { LecturesRepository } from './lectures.repository';
import { LecturesService } from './lectures.service';

@Module({
  imports: [StorageModule, EventsModule, CourseFilesModule],
  providers: [LecturesService, LecturesRepository],
  exports: [LecturesService],
})
export class LecturesModule {}
