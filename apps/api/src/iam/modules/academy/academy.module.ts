import { Module } from '@nestjs/common';
import { EventsModule } from '../../../events/events.module';
import { StorageModule } from '../../../storage/storage.module';
import { AcademiesRepository } from './academies.repository';
import { AcademiesService } from './academies.service';

@Module({
  imports: [StorageModule, EventsModule],
  providers: [AcademiesService, AcademiesRepository],
  exports: [AcademiesService],
})
export class AcademyModule {}
