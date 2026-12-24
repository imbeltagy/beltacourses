import { Module } from '@nestjs/common';
import { AcademiesModule } from '../academies/academies.module';
import { SalesModule } from '../purchases/modules/sales/sales.module';
import { CoursesFacade } from './courses.facade';
import { AcademyCoursesController } from './controllers/academy-courses.controller';
import { CatalogueController } from './controllers/catalogue.controller';
import { CourseModulesController } from './controllers/course-modules.controller';
import { CoursesController } from './controllers/courses.controller';
import { LecturesController } from './controllers/lectures.controller';
import { CourseResourceModule } from './modules/course/course.module';
import { CourseModulesModule } from './modules/course-modules/course-modules.module';
import { CatalogueModule } from './modules/catalogue/catalogue.module';
import { LecturesModule } from './modules/lectures/lectures.module';
import { OwnedCoursesModule } from './modules/owned/owned-courses.module';
import { ProgressModule } from './modules/progress/progress.module';
import { PublishingModule } from './modules/publishing/publishing.module';
import { SavedCoursesModule } from './modules/saved/saved-courses.module';
import { LearningController } from './controllers/learning.controller';

@Module({
  imports: [
    CourseResourceModule,
    CourseModulesModule,
    LecturesModule,
    PublishingModule,
    CatalogueModule,
    SavedCoursesModule,
    OwnedCoursesModule,
    ProgressModule,
    AcademiesModule,
    SalesModule,
  ],
  controllers: [
    CoursesController,
    AcademyCoursesController,
    CourseModulesController,
    LecturesController,
    CatalogueController,
    LearningController,
  ],
  providers: [CoursesFacade],
  exports: [CoursesFacade],
})
export class CoursesModule {}
