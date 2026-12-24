import { Module } from '@nestjs/common';
import { AcademiesFacade } from './academies.facade';
import { AcademiesController } from './controllers/academies.controller';
import { AcademyInvitationsController } from './controllers/academy-invitations.controller';
import { AcademyMembersController } from './controllers/academy-members.controller';
import { InvitationRegistrationController } from './controllers/invitation-registration.controller';
import { InvitationsController } from './controllers/invitations.controller';
import { AcademyModule } from './modules/academy/academy.module';
import { InvitationsModule } from './modules/invitations/invitations.module';
import { MembersModule } from './modules/members/members.module';

@Module({
  imports: [AcademyModule, MembersModule, InvitationsModule],
  controllers: [
    AcademiesController,
    AcademyMembersController,
    AcademyInvitationsController,
    InvitationsController,
    InvitationRegistrationController,
  ],
  providers: [AcademiesFacade],
  exports: [AcademiesFacade],
})
export class AcademiesModule {}
