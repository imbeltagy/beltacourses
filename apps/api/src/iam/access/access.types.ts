import type { AcademyRole, Prisma, Role } from '@repo/db';

export const ACADEMY_INCLUDE = {
  logo: true,
} as const satisfies Prisma.AcademyInclude;

export type AcademyWithLogo = Prisma.AcademyGetPayload<{
  include: typeof ACADEMY_INCLUDE;
}>;

/** What `@AccessResource('academies')` returns. */
export type AcademyAccess = {
  academy: AcademyWithLogo;
  /** The caller's own role; `null` when they are not an active member. */
  role: AcademyRole | null;
};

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

/** The loaded shape of every resource `access` in `@Auth()` can name. */
export type AccessResources = {
  academies: AcademyAccess;
  courses: CourseAccess;
};

export type ResourceName = keyof AccessResources;

/** Where the id of each resource is in the request. */
export type AccessSources = {
  academies:
    | { param: string }
    /** Without an id in the body, the caller needs the main role `otherwise`. */
    | { body: string; otherwise: Role };
  /** `of`: the id is of a module or a lecture, and the course is the one that holds it. */
  courses: { param: string; of?: 'module' | 'lecture' };
};

export type AccessOptions = Partial<AccessSources>;

/** `null` for a resource whose id was optional and not sent. */
export type LoadedResources = {
  [R in ResourceName]?: AccessResources[R] | null;
};
