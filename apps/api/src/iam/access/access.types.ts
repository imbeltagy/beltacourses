import type { AcademyRole, Prisma } from '@repo/db';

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

/** The loaded shape of every resource `access` in `@Auth()` can name. */
export type AccessResources = {
  academies: AcademyAccess;
};

export type ResourceName = keyof AccessResources;

/** Where the id of each resource is in the request. */
export type AccessOptions = Partial<Record<ResourceName, { param: string }>>;
