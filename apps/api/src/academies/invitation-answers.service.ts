import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { isModerator } from '../iam/constants/auth.constants';
import { PasswordService } from '../iam/modules/auth/password.service';
import { UserService } from '../iam/modules/user/user.service';
import type { RequestUser, UserWithRelations } from '../iam/types/auth.types';
import { normalizeEmail } from '../iam/utils/email.util';
import type { FileToUpload } from '../storage/storage.types';
import {
  InvitationStatus,
  type InvitationLookup,
  type InvitationWithAcademy,
} from './academies.types';
import { AcademyInvitationsRepository } from './academy-invitations.repository';
import type { RegisterInvitationDto } from './dto/request/register-invitation.dto';
import { invitationStatusOf } from './invitation-status.util';
import { hashInvitationToken } from './invitation-token.util';

type Caller = Pick<RequestUser, 'id' | 'email'>;

/** What the invited person does with the token from the email. */
@Injectable()
export class InvitationAnswersService {
  constructor(
    private readonly invitationsRepository: AcademyInvitationsRepository,
    private readonly passwordService: PasswordService,
    private readonly userService: UserService,
  ) {}

  async lookup(token: string): Promise<InvitationLookup> {
    const invitation = await this.findUsable(token);
    const accounts = await this.invitationsRepository.findAccounts(
      invitation.email,
    );
    const account =
      accounts.find(({ email }) => email === invitation.email) ?? accounts[0];
    return {
      academy: invitation.academy,
      email: account?.email ?? invitation.email,
      role: invitation.role,
      has_account: account !== undefined,
    };
  }

  async accept(caller: Caller, token: string): Promise<void> {
    const invitation = await this.findOwn(caller, token);
    const accounts = await this.invitationsRepository.findAccounts(
      invitation.email,
    );
    if (accounts.some(({ role }) => isModerator(role))) {
      throw new AppException(ErrorCode.STAFF_CANNOT_JOIN_ACADEMY);
    }
    await this.invitationsRepository.accept(caller.id, invitation);
  }

  async decline(caller: Caller, token: string): Promise<void> {
    const invitation = await this.findOwn(caller, token);
    const declined = await this.invitationsRepository.decline(invitation);
    if (!declined) throw new AppException(ErrorCode.INVALID_INVITATION_TOKEN);
  }

  async register(
    { invitation_token, name, password }: RegisterInvitationDto,
    avatar?: FileToUpload,
  ): Promise<UserWithRelations> {
    const invitation = await this.findUsable(invitation_token);
    const accounts = await this.invitationsRepository.findAccounts(
      invitation.email,
    );
    if (accounts.length > 0) {
      throw new AppException(ErrorCode.EMAIL_ALREADY_EXISTS);
    }

    const hashedPassword = await this.passwordService.hash(password);
    return this.userService.createInvited(
      invitation,
      { name, hashedPassword },
      avatar,
    );
  }

  private async findOwn(
    { email }: Caller,
    token: string,
  ): Promise<InvitationWithAcademy> {
    const invitation = await this.findUsable(token);
    if (normalizeEmail(email) !== invitation.email) {
      throw new AppException(ErrorCode.INVITATION_FOR_ANOTHER_ACCOUNT);
    }
    return invitation;
  }

  private async findUsable(token: string): Promise<InvitationWithAcademy> {
    const invitation = await this.invitationsRepository.findByTokenHash(
      hashInvitationToken(token),
    );
    if (
      !invitation ||
      invitationStatusOf(invitation) !== InvitationStatus.pending
    ) {
      throw new AppException(ErrorCode.INVALID_INVITATION_TOKEN);
    }
    return invitation;
  }
}
