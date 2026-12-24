import { Module } from '@nestjs/common';
import { StorageModule } from '../../../storage/storage.module';
import { CourseFilesService } from './course-files.service';

@Module({
  imports: [StorageModule],
  providers: [CourseFilesService],
  exports: [CourseFilesService],
})
export class CourseFilesModule {}
