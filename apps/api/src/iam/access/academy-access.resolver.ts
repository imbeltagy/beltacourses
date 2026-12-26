import { Injectable } from '@nestjs/common';
import { IamPrismaService } from '../prisma/iam-prisma.service';
import type { AcademyAccess } from './access.types';

/** Talks to Prisma and nothing else. */
@Injectable()
export class AcademyAccessResolver {
  constructor(private readonly prisma: IamPrismaService) {}

  async resolve(id: string, userId: string): Promise<AcademyAccess | null> {
    const row = await this.prisma.client.academy.findUnique({
      where: { id },
      include: {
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
