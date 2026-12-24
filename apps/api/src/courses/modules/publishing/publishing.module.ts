import { Module } from '@nestjs/common';
import { AcademiesModule } from '../../../academies/academies.module';
import { PublishingRepository } from './publishing.repository';
import { PublishingService } from './publishing.service';

@Module({
  imports: [AcademiesModule],
  providers: [PublishingService, PublishingRepository],
  exports: [PublishingService],
})
export class PublishingModule {}
