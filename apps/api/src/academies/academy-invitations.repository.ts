import { Injectable } from '@nestjs/common';
import { PrismaService } from '@repo/backend/prisma';
import {
  AcademyInvitationStatus,
  type AcademyInvitation,
  type Prisma,
  type User,
} from '@repo/db';
import { InvitationStatus, type NewInvitation } from './academies.types';
import type { ListAcademyInvitationsQueryDto } from './dto/request/list-academy-invitations.dto';
import { whereInvitationStatus } from './invitation-status.util';

@Injectable()
export class AcademyInvitationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(
    academyId: string,
    query: ListAcademyInvitationsQueryDto,
  ): Promise<{ items: AcademyInvitation[]; total: number }> {
    const where: Prisma.AcademyInvitationWhereInput = {
      academy_id: academyId,
      ...(query.role ? { role: query.role } : {}),
      ...(query.status ? whereInvitationStatus(query.status) : {}),
      ...(query.search
        ? { email: { contains: query.search, mode: 'insensitive' } }
        : {}),
    };

    const [items, total] = await this.prisma.client.$transaction([
      this.prisma.client.academyInvitation.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.client.academyInvitation.count({ where }),
    ]);

    return { items, total };
  }

  /** Expired ones included. */
  findPending(
    academyId: string,
    id: string,
  ): Promise<AcademyInvitation | null> {
    return this.prisma.client.academyInvitation.findFirst({
      where: {
        id,
        academy_id: academyId,
        status: AcademyInvitationStatus.pending,
      },
    });
  }

  /**
   * Replaces an expired invitation of the same email and role. `null` when one
   * is still pending.
   */
  create(data: NewInvitation): Promise<AcademyInvitation | null> {
    const { academy_id, email, role } = data;
    return this.prisma.client.$transaction(async (tx) => {
      await tx.academyInvitation.deleteMany({
        where: {
          academy_id,
          email,
          role,
          ...whereInvitationStatus(InvitationStatus.expired),
        },
      });
      const [created] = await tx.academyInvitation.createManyAndReturn({
        data,
        skipDuplicates: true,
      });
      return created ?? null;
    });
  }

  /** `null` when the invitation is no longer pending. */
  async renew(
    id: string,
    data: Pick<AcademyInvitation, 'token_hash' | 'expires_at'>,
  ): Promise<AcademyInvitation | null> {
    const [renewed] =
      await this.prisma.client.academyInvitation.updateManyAndReturn({
        where: { id, status: AcademyInvitationStatus.pending },
        data,
      });
    return renewed ?? null;
  }

  /** Returns how many rows changed: 0 when the invitation is no longer pending. */
  async cancel(id: string): Promise<number> {
    const result = await this.prisma.client.academyInvitation.updateMany({
      where: { id, status: AcademyInvitationStatus.pending },
      data: { status: AcademyInvitationStatus.cancelled },
    });
    return result.count;
  }

  /** Several accounts can share one email that differs only by case. */
  findAccounts(
    normalizedEmail: string,
  ): Promise<Pick<User, 'id' | 'email' | 'role'>[]> {
    // Not Prisma's insensitive `equals`: it reads `_` and `%` as wildcards.
    return this.prisma.client.$queryRaw`
      SELECT "id", "email", "role" FROM "users"
      WHERE lower("email") = ${normalizedEmail} AND "deleted_at" IS NULL`;
  }

  async hasActiveMember(
    academyId: string,
    userIds: string[],
  ): Promise<boolean> {
    const member = await this.prisma.client.academyMember.findFirst({
      where: {
        academy_id: academyId,
        user_id: { in: userIds },
        deleted_at: null,
      },
      select: { id: true },
    });
    return member !== null;
  }
}
