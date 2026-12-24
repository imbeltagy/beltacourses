import type { Paginated, PaginationQuery } from "./common";

/**
 * Mirrors `GroupResponse` in `apps/api/src/groups/dto/response/group.dto.ts`.
 *
 * The API's own model is `Group` + `GroupPermission`; an older admin project
 * called these "roles" and modelled them differently. This is the current
 * shape — do not port the old one.
 */
export type Group = {
  id: string;
  name: string;
  description: string | null;
  /** Values from the hardcoded permission catalog, e.g. `users:read`. */
  permissions: string[];
  users_count: number;
  created_at: string;
  updated_at: string;
};

export type ListGroupsQuery = PaginationQuery & {
  /** Matches the group name, case-insensitive. */
  search?: string;
};

export type ListGroupsResponse = Paginated<Group>;

export type PermissionCatalogEntry = {
  permission: string;
  /** Permissions this one makes no sense without. The API does not enforce it. */
  depends_on: string[];
};

/**
 * `GET /groups/permissions` — resource -> action -> entry, e.g.
 * `{ USERS: { READ: { permission: "users:read", depends_on: [] }, ... } }`.
 * A UI renders one section per resource.
 */
export type PermissionCatalog = Record<
  string,
  Record<string, PermissionCatalogEntry>
>;

export type CreateGroupInput = {
  name: string;
  description?: string | null;
  /** Must be non-empty, and every value must come from the catalog. */
  permissions: string[];
};

/** Sending `permissions` replaces the whole set — never a merge. */
export type UpdateGroupInput = Partial<CreateGroupInput>;
