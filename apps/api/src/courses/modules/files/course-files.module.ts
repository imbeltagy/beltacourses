import { Module } from '@nestjs/common';
import { CourseFilesRepository } from './course-files.repository';
import { CourseFilesService } from './course-files.service';

@Module({
  providers: [CourseFilesService, CourseFilesRepository],
  exports: [CourseFilesService],
})
export class CourseFilesModule {}
