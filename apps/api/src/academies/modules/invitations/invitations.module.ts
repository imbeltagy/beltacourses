import { Module } from '@nestjs/common';
import { EmailModule } from '../../../email/email.module';
import { IamModule } from '../../../iam/iam.module';
import { AcademyInvitationsRepository } from './academy-invitations.repository';
import { AcademyInvitationsService } from './academy-invitations.service';
import { InvitationAnswersService } from './invitation-answers.service';

@Module({
  imports: [EmailModule, IamModule],
  providers: [
    AcademyInvitationsService,
    AcademyInvitationsRepository,
    InvitationAnswersService,
  ],
  exports: [AcademyInvitationsService, InvitationAnswersService],
})
export class InvitationsModule {}
