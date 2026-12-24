import type { ListGroupsQuery } from "../types/api/groups";
import type { ListUsersQuery } from "../types/api/users";

/**
 * Every react-query key in one place. Each key starts with its parent's, so
 * invalidating `users.all` refreshes every user query, `users.lists()` only the
 * lists.
 */
export const queryKeys = {
  users: {
    all: ["users"] as const,
    lists: () => [...queryKeys.users.all, "list"] as const,
    list: (query: ListUsersQuery) =>
      [...queryKeys.users.lists(), query] as const,
    details: () => [...queryKeys.users.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.users.details(), id] as const,
    current: () => [...queryKeys.users.all, "current"] as const,
  },
  groups: {
    all: ["groups"] as const,
    lists: () => [...queryKeys.groups.all, "list"] as const,
    list: (query: ListGroupsQuery) =>
      [...queryKeys.groups.lists(), query] as const,
    details: () => [...queryKeys.groups.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.groups.details(), id] as const,
    permissionCatalog: () =>
      [...queryKeys.groups.all, "permission-catalog"] as const,
  },
  invitations: {
    all: ["invitations"] as const,
    lookup: (token: string) =>
      [...queryKeys.invitations.all, "lookup", token] as const,
  },
};
