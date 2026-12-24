import type { UserAcademy } from "./academies";
import type { RegisterableRole } from "./auth";
import type { Paginated, PaginationQuery } from "./common";

export const ROLES = [
  "student",
  "teacher",
  "academy_moderator",
  "admin",
  "super_admin",
] as const;

export type Role = (typeof ROLES)[number];

/** `super_admin` is never assignable over HTTP. */
export const ASSIGNABLE_ROLES = ROLES.filter(
  (role) => role !== "super_admin",
) as Exclude<Role, "super_admin">[];

/** Roles that may sign in to the admin panel at all. */
export const MODERATOR_ROLES: Role[] = ["admin", "super_admin"];

export const GENDERS = ["male", "female"] as const;
export type Gender = (typeof GENDERS)[number];

export type UserAvatar = {
  id: string;
  url: string;
};

/** Only an admin ever has one. */
export type UserGroupRef = {
  id: string;
  name: string;
};

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  confirmed: boolean;
  bio: string | null;
  gender: Gender | null;
  date_of_birth: string | null;
  avatar: UserAvatar | null;
  group: UserGroupRef | null;
  created_at: string;
  updated_at: string;
};

export type UserDetails = User & {
  /** `null` when the caller may not read academies. */
  academies: UserAcademy[] | null;
};

/** The signed-in user. */
export type CurrentUser = UserDetails & {
  /** What an admin's group holds. Empty for clients and super admins. */
  permissions: string[];
};

export type ListUsersQuery = PaginationQuery & {
  role?: Role;
  /** Matches name or email, case-insensitive. */
  search?: string;
  /** Current members of this academy. Ignored without `academies:read`. */
  academy_id?: string;
};

export type ListUsersResponse = Paginated<User>;

export type CreateUserInput = {
  email: string;
  name: string;
  role?: Exclude<Role, "super_admin">;
  bio?: string;
  gender?: Gender;
  date_of_birth?: string;
  avatar?: File;
};

export type UpdateUserInput = {
  name?: string;
  bio?: string | null;
  gender?: Gender | null;
  date_of_birth?: string | null;
  avatar?: File;
};

export type UpdateCurrentUserInput = UpdateUserInput & {
  role?: RegisterableRole;
};
