import { Injectable } from '@nestjs/common';
import { PrismaService } from '@repo/backend/prisma';
import type { Prisma } from '@repo/db';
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
  constructor(private readonly prisma: PrismaService) {}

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
}
