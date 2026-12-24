import { Injectable } from '@nestjs/common';
import { PrismaService } from '@repo/backend/prisma';
import type { AcademyRole, Prisma } from '@repo/db';
import {
  COURSE_OMIT,
  type AccessSources,
  type CourseAccess,
} from './access.types';

/** Talks to Prisma and nothing else. */
@Injectable()
export class CourseAccessResolver {
  constructor(private readonly prisma: PrismaService) {}

  async resolve(
    id: string,
    userId: string,
    of: AccessSources['courses']['of'],
  ): Promise<CourseAccess | null> {
    const course = await this.prisma.client.course.findFirst({
      where: { ...holding(id, of), deleted_at: null },
      omit: COURSE_OMIT,
    });
    if (!course) return null;

    return {
      course,
      is_author: course.author_id === userId,
      role: await this.findRole(course.academy_id, userId),
    };
  }

  private async findRole(
    academyId: string | null,
    userId: string,
  ): Promise<AcademyRole | null> {
    if (!academyId) return null;

    const member = await this.prisma.client.academyMember.findFirst({
      where: { academy_id: academyId, user_id: userId, deleted_at: null },
      select: { role: true },
    });
    return member?.role ?? null;
  }
}

function holding(
  id: string,
  of: AccessSources['courses']['of'],
): Prisma.CourseWhereInput {
  if (of === 'module') return { modules: { some: { id } } };
  if (of === 'lecture') return { lectures: { some: { id } } };
  return { id };
}
