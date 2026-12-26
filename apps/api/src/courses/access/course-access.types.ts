import type { AcademyRole } from '../../iam/prisma/generated/enums';
import type { Prisma } from '../prisma/generated/client';

/** The introduction can be long, and no access check needs it. */
export const COURSE_OMIT = {
  introduction: true,
} as const satisfies Prisma.CourseOmit;

export type CourseSummary = Prisma.CourseGetPayload<{
  omit: typeof COURSE_OMIT;
}>;

/** What `@AccessResource('courses')` returns. */
export type CourseAccess = {
  course: CourseSummary;
  is_author: boolean;
  /** The caller's own role in the course's academy; `null` when they are not an active member. */
  role: AcademyRole | null;
  /** The route asks for something of a published course that anyone may watch. */
  is_preview: boolean;
  /** The caller bought it and was not refunded. */
  is_owned: boolean;
  /** The route names a lecture the owner has not unlocked yet. */
  is_locked: boolean;
};
