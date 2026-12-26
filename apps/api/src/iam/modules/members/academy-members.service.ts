import { Injectable } from '@nestjs/common';
import type { EmailLocale } from '@repo/backend/email';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { Paginated } from '@repo/backend/pagination';
import { AcademyRole } from '../../prisma/generated/client';
import { AccountEmailsService } from '../../../email/account-emails.service';
import type { AcademyAccess } from '../../access/access.types';
import {
  MemberStatus,
  type AcademyMemberWithUser,
} from '../../types/academies.types';
import { AcademyMembersRepository } from './academy-members.repository';
import { canManageRole } from '../../utils/academy-roles.util';
import type { ListAcademyMembersQueryDto } from '../../dto/request/list-academy-members.dto';

@Injectable()
export class AcademyMembersService {
  constructor(
    private readonly membersRepository: AcademyMembersRepository,
    private readonly accountEmails: AccountEmailsService,
  ) {}

  async list(
    { academy, role }: AcademyAccess,
    query: ListAcademyMembersQueryDto,
  ): Promise<Paginated<AcademyMemberWithUser>> {
    const { items, total } = await this.membersRepository.findMany(
      academy.id,
      role === AcademyRole.teacher
        ? { ...query, role: AcademyRole.teacher, status: MemberStatus.active }
        : query,
    );
    return {
      data: items,
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async remove(
    { academy, role }: AcademyAccess,
    userId: string,
    locale: EmailLocale,
  ): Promise<void> {
    const member = await this.findActive(academy.id, userId);
    if (member.role === AcademyRole.owner) {
      throw new AppException(ErrorCode.ACADEMY_OWNER_CANNOT_LEAVE);
    }
    if (!canManageRole(role, member.role)) {
      throw new AppException(ErrorCode.FORBIDDEN);
    }

    await this.end(member);
    await this.accountEmails.sendAcademyMemberRemoved(
      member.user,
      academy.name,
      locale,
    );
  }

  async setProfitShare(
    { academy, role }: AcademyAccess,
    userId: string,
    profitShare: number,
    locale: EmailLocale,
  ): Promise<void> {
    const member = await this.membersRepository.findMembership(
      academy.id,
      userId,
    );
    if (!member || member.user.deleted_at) {
      throw new AppException(ErrorCode.ACADEMY_MEMBER_NOT_FOUND);
    }
    if (
      member.role === AcademyRole.owner ||
      !canManageRole(role, member.role)
    ) {
      throw new AppException(ErrorCode.FORBIDDEN);
    }

    const changed = await this.membersRepository.setProfitShare(
      member.id,
      profitShare,
    );
    if (changed > 0) {
      await this.accountEmails.sendProfitShare(
        member.user,
        { academyName: academy.name, profitShare },
        locale,
      );
    }
  }

  /** `null` when none is set, also for someone who was never a member. */
  async findProfitShare(
    academyId: string,
    userId: string,
  ): Promise<number | null> {
    const member = await this.membersRepository.findMembership(
      academyId,
      userId,
    );
    return member?.profit_share ?? null;
  }

  findRoles(userId: string, academyIds: string[]) {
    return this.membersRepository.findRoles(userId, academyIds);
  }

  findActiveUserIds(academyId: string, userIds: string[]): Promise<string[]> {
    return this.membersRepository.findActiveUserIds(academyId, userIds);
  }

  async leave(
    { academy }: AcademyAccess,
    userId: string,
    locale: EmailLocale,
  ): Promise<void> {
    const member = await this.findActive(academy.id, userId);

    await this.end(member);
    await this.accountEmails.sendAcademyMemberLeft(
      member.user,
      academy.name,
      locale,
    );
  }

  private async findActive(
    academyId: string,
    userId: string,
  ): Promise<AcademyMemberWithUser> {
    const member = await this.membersRepository.findActive(academyId, userId);
    if (!member) throw new AppException(ErrorCode.ACADEMY_MEMBER_NOT_FOUND);
    return member;
  }

  private async end(member: AcademyMemberWithUser): Promise<void> {
    const changed = await this.membersRepository.end(member.id);
    if (changed === 0) {
      throw new AppException(ErrorCode.ACADEMY_MEMBER_NOT_FOUND);
    }
  }
}
