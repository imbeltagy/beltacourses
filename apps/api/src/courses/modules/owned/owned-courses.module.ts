import { Module } from '@nestjs/common';
import { EventsModule } from '../../../events/events.module';
import { CourseResourceModule } from '../course/course.module';
import { ProgressModule } from '../progress/progress.module';
import { OwnedCoursesEventsHandler } from './owned-courses-events.handler';
import { OwnedCoursesRepository } from './owned-courses.repository';
import { OwnedCoursesService } from './owned-courses.service';

@Module({
  imports: [EventsModule, CourseResourceModule, ProgressModule],
  providers: [
    OwnedCoursesService,
    OwnedCoursesRepository,
    OwnedCoursesEventsHandler,
  ],
  exports: [OwnedCoursesService],
})
export class OwnedCoursesModule {}
