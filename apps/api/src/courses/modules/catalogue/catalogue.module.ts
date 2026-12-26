import { Module } from '@nestjs/common';
import { AcademiesModule } from '../../../iam/academies.module';
import { IamModule } from '../../../iam/iam.module';
import { CourseResourceModule } from '../course/course.module';
import { CatalogueRepository } from './catalogue.repository';
import { CatalogueService } from './catalogue.service';

@Module({
  imports: [IamModule, AcademiesModule, CourseResourceModule],
  providers: [CatalogueService, CatalogueRepository],
  exports: [CatalogueService],
})
export class CatalogueModule {}
