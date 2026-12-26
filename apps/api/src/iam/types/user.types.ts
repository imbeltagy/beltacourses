import type { Prisma, User } from '../prisma/generated/client';
import { USER_INCLUDE, type UserWithRelations } from './auth.types';
import type { FileToUpload } from '@repo/backend/multipart';

export type { User };

export const USER_DETAILS_INCLUDE = {
  ...USER_INCLUDE,
  academy_memberships: {
    where: { deleted_at: null },
    include: { academy: true },
    orderBy: { joined_at: 'desc' },
  },
} as const satisfies Prisma.UserInclude;

export type UserWithAcademies = Prisma.UserGetPayload<{
  include: typeof USER_DETAILS_INCLUDE;
}>;

/** `academy_memberships` is `null` when the caller may not see them. */
export type UserDetails = UserWithRelations & {
  academy_memberships: UserWithAcademies['academy_memberships'] | null;
};

export type UserName = Pick<User, 'id' | 'name'>;

export type UserContact = Pick<User, 'name' | 'email'>;

/** The columns of an account to create. */
export type NewUser = Prisma.UserUncheckedUpdateInput & {
  email: string;
  name: string;
};

/** A file that arrived in the request, or the id of one `uploaderId` uploaded. */
export type NewImage =
  | { file: FileToUpload }
  | { id: string; uploaderId: string };

/** An academy created together with its owner's account. */
export type NewAcademy = {
  name: string;
  description?: string;
  logo?: NewImage;
};

/** What anyone may know about a teacher. Never the email. */
export const PUBLIC_PROFILE_SELECT = {
  id: true,
  name: true,
  bio: true,
  avatar_id: true,
  avatar_url: true,
} as const satisfies Prisma.UserSelect;

export type PublicProfile = Prisma.UserGetPayload<{
  select: typeof PUBLIC_PROFILE_SELECT;
}>;

export type PublicProfilesQuery = {
  search?: string;
  page: number;
  limit: number;
};
