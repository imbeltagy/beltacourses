import { Injectable } from '@nestjs/common';
import { PrismaService } from '@repo/backend/prisma';
import { ACADEMY_INCLUDE, type AcademyAccess } from './access.types';

/** Talks to Prisma and nothing else. */
@Injectable()
export class AcademyAccessResolver {
  constructor(private readonly prisma: PrismaService) {}

  async resolve(id: string, userId: string): Promise<AcademyAccess | null> {
    const row = await this.prisma.client.academy.findUnique({
      where: { id },
      include: {
        ...ACADEMY_INCLUDE,
        members: {
          where: { user_id: userId, deleted_at: null },
          select: { role: true },
        },
      },
    });
    if (!row) return null;

    const { members, ...academy } = row;
    return { academy, role: members[0]?.role ?? null };
  }
}
