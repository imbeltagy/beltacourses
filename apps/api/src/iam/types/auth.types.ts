import type { Prisma, Role } from '@repo/db';
import type { Request } from 'express';
import type { AccessOptions, LoadedResources } from '../access/access.types';
import type { RoutePermission } from '../constants/permissions.constants';

export const USER_INCLUDE = {
  avatar: true,
  group: true,
} as const satisfies Prisma.UserInclude;

/** A user row as Prisma returns it with `USER_INCLUDE`. */
export type UserWithRelations = Prisma.UserGetPayload<{
  include: typeof USER_INCLUDE;
}>;

export const GROUP_INCLUDE = {
  permissions: true,
  _count: { select: { users: true } },
} as const satisfies Prisma.GroupInclude;

export type GroupWithRelations = Prisma.GroupGetPayload<{
  include: typeof GROUP_INCLUDE;
}>;

/** Which login flow issued a token pair. Decides the issuer and the TTLs. */
export type AuthKind = 'client' | 'moderator';

/** What `@CurrentUser()` returns. */
export type RequestUser = {
  id: string;
  email: string;
  /** Snapshot from the access token. */
  emailConfirmed: boolean;
  name: string;
  role: Role;
  sid: string;
  /** Snapshot from the session; `null` for clients and admins with no group. */
  groupId: string | null;
  permissions: string[];
};

/** The request after `AuthGuard`. */
export type AuthorizedRequest = Request & {
  user: RequestUser | null;
  access?: LoadedResources;
};

type PublicAuthOptions = {
  public: true;
  roles?: never;
  ignore_email_confirmation?: never;
} & (
  | { permissions?: never; access?: never }
  /**
   * Open to anyone the resource's policy grants to a guest, such as a demo lecture.
   * Everyone else needs a session, as on a private route.
   */
  | {
      permissions: RoutePermission | readonly RoutePermission[];
      access: Required<Pick<AccessOptions, 'courses'>>;
    }
);

type SignedInAuthOptions = {
  /** Lets an unconfirmed user in: every main role, or only the listed ones. */
  ignore_email_confirmation?: true | readonly Role[];
} & (
  | {
      public: false;
      roles?: Role | readonly Role[];
      permissions?: RoutePermission | readonly RoutePermission[];
      access?: never;
    }
  | {
      public?: undefined;
      roles: Role | readonly Role[];
      permissions?: RoutePermission | readonly RoutePermission[];
      access?: never;
    }
  | {
      public?: undefined;
      roles?: Role | readonly Role[];
      permissions: RoutePermission | readonly RoutePermission[];
      /**
       * Checks the permissions of each listed resource on that one resource
       * instead of globally, and loads it for `@AccessResource()`.
       */
      access?: AccessOptions;
    }
);

/**
 * Argument of `@Auth()`.
 */
export type AuthOptions = PublicAuthOptions | SignedInAuthOptions;
