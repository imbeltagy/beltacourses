import { Module } from '@nestjs/common';
import { AuthModule } from '../iam/modules/auth/auth.module';
import { UserModule } from '../iam/modules/user/user.module';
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
import { InvitationAnswersService } from './invitation-answers.service';
import { InvitationRegistrationController } from './invitation-registration.controller';
import { InvitationsController } from './invitations.controller';

@Module({
  imports: [StorageModule, EmailModule, AuthModule, UserModule],
  controllers: [
    AcademiesController,
    AcademyMembersController,
    AcademyInvitationsController,
    InvitationsController,
    InvitationRegistrationController,
  ],
  providers: [
    AcademiesService,
    AcademiesRepository,
    AcademyMembersService,
    AcademyMembersRepository,
    AcademyInvitationsService,
    AcademyInvitationsRepository,
    InvitationAnswersService,
  ],
})
export class AcademiesModule {}
