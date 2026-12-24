import { Module } from '@nestjs/common';
import { EmailModule } from '../email/email.module';
import { StorageModule } from '../storage/storage.module';
import { AcademiesController } from './academies.controller';
import { AcademiesRepository } from './academies.repository';
import { AcademiesService } from './academies.service';
import { AcademyMembersController } from './academy-members.controller';
import { AcademyMembersRepository } from './academy-members.repository';
import { AcademyMembersService } from './academy-members.service';

@Module({
  imports: [StorageModule, EmailModule],
  controllers: [AcademiesController, AcademyMembersController],
  providers: [
    AcademiesService,
    AcademiesRepository,
    AcademyMembersService,
    AcademyMembersRepository,
  ],
})
export class AcademiesModule {}
