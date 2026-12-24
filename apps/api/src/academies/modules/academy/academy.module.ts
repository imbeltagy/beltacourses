import { Module } from '@nestjs/common';
import { StorageModule } from '../../../storage/storage.module';
import { AcademiesRepository } from './academies.repository';
import { AcademiesService } from './academies.service';

@Module({
  imports: [StorageModule],
  providers: [AcademiesService, AcademiesRepository],
  exports: [AcademiesService],
})
export class AcademyModule {}
