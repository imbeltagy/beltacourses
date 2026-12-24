import { Module } from '@nestjs/common';
import { AcademiesModule } from '../../../academies/academies.module';
import { EventsModule } from '../../../events/events.module';
import { IamModule } from '../../../iam/iam.module';
import { StorageModule } from '../../../storage/storage.module';
import { CourseFilesModule } from '../files/course-files.module';
import { CourseNamesService } from './course-names.service';
import { CoursesRepository } from './courses.repository';
import { CoursesService } from './courses.service';

@Module({
  imports: [
    IamModule,
    AcademiesModule,
    StorageModule,
    EventsModule,
    CourseFilesModule,
  ],
  providers: [CoursesService, CoursesRepository, CourseNamesService],
  exports: [CoursesService, CourseNamesService],
})
export class CourseResourceModule {}
