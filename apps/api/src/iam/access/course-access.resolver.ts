import { Injectable } from '@nestjs/common';
import { PrismaService } from '@repo/backend/prisma';
import { CourseStatus, type AcademyRole, type Prisma } from '@repo/db';
import {
  findCompletionRows,
  findCourseSteps,
} from '../../courses/utils/progress.queries';
import { progressOf } from '../../courses/utils/progress.util';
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
    userId: string | null,
    of: AccessSources['courses']['of'],
  ): Promise<CourseAccess | null> {
    const course = await this.prisma.client.course.findFirst({
      where: { ...holding(id, of), deleted_at: null },
      omit: COURSE_OMIT,
    });
    if (!course) return null;

    const is_owned = userId !== null && (await this.isOwned(course.id, userId));
    return {
      course,
      is_owned,
      is_locked:
        is_owned &&
        of === 'lecture' &&
        (await this.isLocked(course.id, id, userId)),
      // A course of an academy's staff has no author, which is not "written by a guest".
      is_author: userId !== null && course.author_id === userId,
      role: userId ? await this.findRole(course.academy_id, userId) : null,
      is_preview:
        course.status === CourseStatus.published && (await this.isOpen(id, of)),
    };
  }

  /** Of a published course: the intro video (the course itself) and the demo lectures. */
  private async isOpen(
    id: string,
    of: AccessSources['courses']['of'],
  ): Promise<boolean> {
    if (of === 'module') return false;
    if (of !== 'lecture') return true;

    const demo = await this.prisma.client.lecture.findFirst({
      where: { id, is_demo: true },
      select: { id: true },
    });
    return demo !== null;
  }

  private async isOwned(course_id: string, user_id: string): Promise<boolean> {
    const owned = await this.prisma.client.ownedCourse.findFirst({
      where: { course_id, user_id, revoked_at: null },
      select: { purchase_id: true },
    });
    return owned !== null;
  }

  private async isLocked(
    courseId: string,
    lectureId: string,
    userId: string,
  ): Promise<boolean> {
    const [lectures, rows] = await Promise.all([
      findCourseSteps(this.prisma.client, [courseId]),
      findCompletionRows(this.prisma.client, userId, [courseId]),
    ]);
    return !progressOf(lectures, rows).unlocked_lecture_ids.includes(lectureId);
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
