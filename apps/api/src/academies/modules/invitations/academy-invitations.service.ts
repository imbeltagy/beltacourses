import { Injectable } from '@nestjs/common';
import type { EmailLocale } from '@repo/backend/email';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { Paginated } from '@repo/backend/pagination';
import { AcademyRole, type AcademyInvitation } from '@repo/db';
import { AccountEmailsService } from '../../../email/account-emails.service';
import type { AcademyAccess } from '../../../iam/access/access.types';
import { isModerator } from '../../../iam/constants/auth.constants';
import { PERMISSIONS } from '../../../iam/constants/permissions.constants';
import type { RequestUser } from '../../../iam/types/auth.types';
import { hasGlobalPermission } from '../../../iam/utils/permissions.util';
import {
  INVITATION_TTL_DAYS,
  type InvitableRole,
} from '../../constants/academies.constants';
import { AcademyInvitationsRepository } from './academy-invitations.repository';
import { canManageRole } from '../../utils/academy-roles.util';
import type { ListAcademyInvitationsQueryDto } from '../../dto/request/list-academy-invitations.dto';
import type { SendAcademyInvitationDto } from '../../dto/request/send-academy-invitation.dto';
import {
  hashInvitationToken,
  newInvitationToken,
} from '../../utils/invitation-token.util';

function newExpiry(): Date {
  return new Date(Date.now() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000);
}

@Injectable()
export class AcademyInvitationsService {
  constructor(
    private readonly invitationsRepository: AcademyInvitationsRepository,
    private readonly accountEmails: AccountEmailsService,
  ) {}

  async list(
    { academy, role }: AcademyAccess,
    query: ListAcademyInvitationsQueryDto,
  ): Promise<Paginated<AcademyInvitation>> {
    const { items, total } = await this.invitationsRepository.findMany(
      academy.id,
      role === AcademyRole.academy_moderator
        ? { ...query, role: AcademyRole.teacher }
        : query,
    );
    return {
      data: items,
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async send(
    access: AcademyAccess,
    caller: RequestUser,
    { email, role, profit_share }: SendAcademyInvitationDto,
    locale: EmailLocale,
  ): Promise<AcademyInvitation> {
    if (!canManageRole(access.role, role)) {
      throw new AppException(ErrorCode.FORBIDDEN);
    }
    // An admin needs the second permission only when a share comes along.
    if (
      profit_share !== undefined &&
      access.role === null &&
      !hasGlobalPermission(caller, PERMISSIONS.ACADEMIES_SET_PROFIT_SHARE)
    ) {
      throw new AppException(ErrorCode.FORBIDDEN);
    }
    const isStaff = await this.checkInvitee(access, email);

    const token = newInvitationToken();
    const invitation = await this.invitationsRepository.create({
      academy_id: access.academy.id,
      email,
      role,
      token_hash: hashInvitationToken(token),
      expires_at: newExpiry(),
      invited_by: caller.id,
      profit_share,
    });
    if (!invitation) {
      throw new AppException(ErrorCode.INVITATION_ALREADY_PENDING);
    }

    if (!isStaff) this.emailLater(access, invitation, token, locale);
    return invitation;
  }

  async resend(
    access: AcademyAccess,
    id: string,
    locale: EmailLocale,
  ): Promise<AcademyInvitation> {
    const { email } = await this.findManageable(access, id);
    const isStaff = await this.checkInvitee(access, email);

    const token = newInvitationToken();
    const invitation = await this.invitationsRepository.renew(id, {
      token_hash: hashInvitationToken(token),
      expires_at: newExpiry(),
    });
    if (!invitation) throw new AppException(ErrorCode.INVITATION_NOT_FOUND);

    if (!isStaff) this.emailLater(access, invitation, token, locale);
    return invitation;
  }

  async cancel(access: AcademyAccess, id: string): Promise<void> {
    await this.findManageable(access, id);
    const changed = await this.invitationsRepository.cancel(id);
    if (changed === 0) throw new AppException(ErrorCode.INVITATION_NOT_FOUND);
  }

  private async findManageable(
    { academy, role }: AcademyAccess,
    id: string,
  ): Promise<AcademyInvitation> {
    const invitation = await this.invitationsRepository.findPending(
      academy.id,
      id,
    );
    if (!invitation || !canManageRole(role, invitation.role)) {
      throw new AppException(ErrorCode.INVITATION_NOT_FOUND);
    }
    return invitation;
  }

  /**
   * Whether the email belongs to staff. Throws when it cannot be invited, but
   * tells only an admin (`role` is `null`) that staff is the reason.
   */
  private async checkInvitee(
    { academy, role }: AcademyAccess,
    email: string,
  ): Promise<boolean> {
    const accounts = await this.invitationsRepository.findAccounts(email);
    const isStaff = accounts.some((account) => isModerator(account.role));
    if (isStaff && role === null) {
      throw new AppException(ErrorCode.STAFF_CANNOT_JOIN_ACADEMY);
    }

    const isMember = await this.invitationsRepository.hasActiveMember(
      academy.id,
      accounts.map(({ id }) => id),
    );
    if (isMember) throw new AppException(ErrorCode.ALREADY_ACADEMY_MEMBER);
    return isStaff;
  }

  /** Starts after the response is written, so its timing shows nothing. */
  private emailLater(
    { academy }: AcademyAccess,
    { email, role }: AcademyInvitation,
    token: string,
    locale: EmailLocale,
  ): void {
    setImmediate(
      () =>
        void this.accountEmails.sendAcademyInvitation(
          {
            email,
            role: role as InvitableRole,
            academyName: academy.name,
            token,
          },
          locale,
        ),
    );
  }
}
