import { Module } from '@nestjs/common';
import { CourseResourceModule } from '../course/course.module';
import { SavedCoursesRepository } from './saved-courses.repository';
import { SavedCoursesService } from './saved-courses.service';

@Module({
  imports: [CourseResourceModule],
  providers: [SavedCoursesService, SavedCoursesRepository],
  exports: [SavedCoursesService],
})
export class SavedCoursesModule {}
