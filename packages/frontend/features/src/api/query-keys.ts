import type {
  ListAcademiesQuery,
  ListAcademyInvitationsQuery,
  ListAcademyMembersQuery,
} from "../types/api/academies";
import type { ListCoursesQuery } from "../types/api/courses";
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
  academies: {
    all: ["academies"] as const,
    lists: () => [...queryKeys.academies.all, "list"] as const,
    list: (query: ListAcademiesQuery) =>
      [...queryKeys.academies.lists(), query] as const,
    details: () => [...queryKeys.academies.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.academies.details(), id] as const,
    memberLists: (id: string) =>
      [...queryKeys.academies.all, "members", id] as const,
    memberList: (id: string, query: ListAcademyMembersQuery) =>
      [...queryKeys.academies.memberLists(id), query] as const,
    invitationLists: (id: string) =>
      [...queryKeys.academies.all, "invitations", id] as const,
    invitationList: (id: string, query: ListAcademyInvitationsQuery) =>
      [...queryKeys.academies.invitationLists(id), query] as const,
  },
  courses: {
    all: ["courses"] as const,
    lists: () => [...queryKeys.courses.all, "list"] as const,
    myList: (query: ListCoursesQuery) =>
      [...queryKeys.courses.lists(), "mine", query] as const,
    academyList: (academyId: string, query: ListCoursesQuery) =>
      [...queryKeys.courses.lists(), academyId, query] as const,
    detail: (id: string) => [...queryKeys.courses.all, "detail", id] as const,
    lecture: (id: string) => [...queryKeys.courses.all, "lecture", id] as const,
  },
  invitations: {
    all: ["invitations"] as const,
    lookup: (token: string) =>
      [...queryKeys.invitations.all, "lookup", token] as const,
  },
};
