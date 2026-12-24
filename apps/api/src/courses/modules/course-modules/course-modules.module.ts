import { Module } from '@nestjs/common';
import { EventsModule } from '../../../events/events.module';
import { CourseModulesRepository } from './course-modules.repository';
import { CourseModulesService } from './course-modules.service';

@Module({
  imports: [EventsModule],
  providers: [CourseModulesService, CourseModulesRepository],
  exports: [CourseModulesService],
})
export class CourseModulesModule {}
