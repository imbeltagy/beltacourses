import type { Academy, AcademyRole, Role } from '../prisma/generated/client';
import type { CourseAccess } from '../../courses/access/course-access.types';

/** What `@AccessResource('academies')` returns. */
export type AcademyAccess = {
  academy: Academy;
  /** The caller's own role; `null` when they are not an active member. */
  role: AcademyRole | null;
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
