import { Injectable } from '@nestjs/common';
import { IamPrismaService } from '../../prisma/iam-prisma.service';
import type { AcademyMember, Prisma } from '../../prisma/generated/client';
import {
  ACADEMY_MEMBER_INCLUDE,
  MemberStatus,
  type AcademyMemberWithUser,
} from '../../types/academies.types';
import type { ListAcademyMembersQueryDto } from '../../dto/request/list-academy-members.dto';

const DELETED_AT_BY_STATUS = {
  [MemberStatus.active]: null,
  [MemberStatus.left]: { not: null },
} as const;

@Injectable()
export class AcademyMembersRepository {
  constructor(private readonly prisma: IamPrismaService) {}

  async findMany(
    academyId: string,
    query: ListAcademyMembersQueryDto,
  ): Promise<{ items: AcademyMemberWithUser[]; total: number }> {
    const where: Prisma.AcademyMemberWhereInput = {
      academy_id: academyId,
      ...(query.role ? { role: query.role } : {}),
      ...(query.status
        ? { deleted_at: DELETED_AT_BY_STATUS[query.status] }
        : {}),
      ...(query.search
        ? {
            user: {
              OR: [
                { name: { contains: query.search, mode: 'insensitive' } },
                { email: { contains: query.search, mode: 'insensitive' } },
              ],
            },
          }
        : {}),
    };

    const [items, total] = await this.prisma.client.$transaction([
      this.prisma.client.academyMember.findMany({
        where,
        include: ACADEMY_MEMBER_INCLUDE,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { joined_at: 'desc' },
      }),
      this.prisma.client.academyMember.count({ where }),
    ]);

    return { items, total };
  }

  findActive(
    academyId: string,
    userId: string,
  ): Promise<AcademyMemberWithUser | null> {
    return this.prisma.client.academyMember.findFirst({
      where: { academy_id: academyId, user_id: userId, deleted_at: null },
      include: ACADEMY_MEMBER_INCLUDE,
    });
  }

  /** Returns how many rows changed: 0 when the membership already ended. */
  async end(id: string): Promise<number> {
    const result = await this.prisma.client.academyMember.updateMany({
      where: { id, deleted_at: null },
      data: { deleted_at: new Date() },
    });
    return result.count;
  }

  /** Of an active member or of one who left: a share keeps applying to their courses. */
  findMembership(
    academyId: string,
    userId: string,
  ): Promise<AcademyMemberWithUser | null> {
    return this.prisma.client.academyMember.findFirst({
      where: { academy_id: academyId, user_id: userId },
      include: ACADEMY_MEMBER_INCLUDE,
    });
  }

  /** Returns how many rows changed: 0 when it already had this share. */
  async setProfitShare(id: string, profit_share: number): Promise<number> {
    const result = await this.prisma.client.academyMember.updateMany({
      where: {
        id,
        OR: [{ profit_share: null }, { profit_share: { not: profit_share } }],
      },
      data: { profit_share },
    });
    return result.count;
  }

  /** The caller's active memberships among these academies. */
  findRoles(
    userId: string,
    academyIds: string[],
  ): Promise<Pick<AcademyMember, 'academy_id' | 'role'>[]> {
    return this.prisma.client.academyMember.findMany({
      where: {
        user_id: userId,
        academy_id: { in: academyIds },
        deleted_at: null,
      },
      select: { academy_id: true, role: true },
    });
  }

  async findActiveUserIds(
    academyId: string,
    userIds: string[],
  ): Promise<string[]> {
    const rows = await this.prisma.client.academyMember.findMany({
      where: {
        academy_id: academyId,
        user_id: { in: userIds },
        deleted_at: null,
      },
      select: { user_id: true },
    });
    return rows.map(({ user_id }) => user_id);
  }
}
