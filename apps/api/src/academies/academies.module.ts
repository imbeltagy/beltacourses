import { Module } from '@nestjs/common';
import { EmailModule } from '../email/email.module';
import { StorageModule } from '../storage/storage.module';
import { AcademiesController } from './academies.controller';
import { AcademiesRepository } from './academies.repository';
import { AcademiesService } from './academies.service';
import { AcademyInvitationsController } from './academy-invitations.controller';
import { AcademyInvitationsRepository } from './academy-invitations.repository';
import { AcademyInvitationsService } from './academy-invitations.service';
import { AcademyMembersController } from './academy-members.controller';
import { AcademyMembersRepository } from './academy-members.repository';
import { AcademyMembersService } from './academy-members.service';

@Module({
  imports: [StorageModule, EmailModule],
  controllers: [
    AcademiesController,
    AcademyMembersController,
    AcademyInvitationsController,
  ],
  providers: [
    AcademiesService,
    AcademiesRepository,
    AcademyMembersService,
    AcademyMembersRepository,
    AcademyInvitationsService,
    AcademyInvitationsRepository,
  ],
})
export class AcademiesModule {}
