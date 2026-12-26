import { Injectable } from '@nestjs/common';
import { ErrorCode } from '@repo/backend/errors';
import { CoursesPrismaService } from '../prisma/courses-prisma.service';
import { CourseStatus, type Prisma } from '../prisma/generated/client';
import { type AcademyRole } from '../../iam/prisma/generated/enums';
import { AcademiesFacade } from '../../iam/academies.facade';
import { ResourceAccessService } from '../../iam/access/resource-access.service';
import { coursePolicy } from './course.policy';
import { isCourseOwned } from '../utils/owned.queries';
import { openReached } from '../utils/progress.queries';
import { progressOf } from '../utils/progress.util';
import { type AccessSources } from '../../iam/access/access.types';
import { COURSE_OMIT, type CourseAccess } from './course-access.types';

const NOT_FOUND = {
  course: ErrorCode.COURSE_NOT_FOUND,
  module: ErrorCode.COURSE_MODULE_NOT_FOUND,
  lecture: ErrorCode.LECTURE_NOT_FOUND,
};

/** Tells `@Auth()` how to load a course and what the caller may do with it. */
@Injectable()
export class CourseAccessResolver {
  constructor(
    private readonly prisma: CoursesPrismaService,
    private readonly academies: AcademiesFacade,
    resourceAccess: ResourceAccessService,
  ) {
    resourceAccess.register('courses', {
      resolve: (id, userId, { of }) => this.resolve(id, userId, of),
      policy: coursePolicy,
      notFound: ({ of }) => NOT_FOUND[of ?? 'course'],
    });
  }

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

    const is_owned =
      userId !== null &&
      (await isCourseOwned(this.prisma.client, userId, course.id));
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

  /** Stores what the sequence opens, see `openReached`. */
  private async isLocked(
    courseId: string,
    lectureId: string,
    userId: string,
  ): Promise<boolean> {
    const { steps, rows } = await openReached(this.prisma.client, userId, [
      courseId,
    ]);
    return !progressOf(steps, rows).unlocked_lecture_ids.includes(lectureId);
  }

  private async findRole(
    academyId: string | null,
    userId: string,
  ): Promise<AcademyRole | null> {
    if (!academyId) return null;

    const [member] = await this.academies.findRoles(userId, [academyId]);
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
