import { Module } from '@nestjs/common';
import { AcademyCoursesController } from './controllers/academy-courses.controller';
import { CatalogueController } from './controllers/catalogue.controller';
import { CourseModulesController } from './controllers/course-modules.controller';
import { CoursesController } from './controllers/courses.controller';
import { LecturesController } from './controllers/lectures.controller';
import { CourseResourceModule } from './modules/course/course.module';
import { CourseModulesModule } from './modules/course-modules/course-modules.module';
import { CatalogueModule } from './modules/catalogue/catalogue.module';
import { LecturesModule } from './modules/lectures/lectures.module';
import { PublishingModule } from './modules/publishing/publishing.module';

@Module({
  imports: [
    CourseResourceModule,
    CourseModulesModule,
    LecturesModule,
    PublishingModule,
    CatalogueModule,
  ],
  controllers: [
    CoursesController,
    AcademyCoursesController,
    CourseModulesController,
    LecturesController,
    CatalogueController,
  ],
})
export class CoursesModule {}
