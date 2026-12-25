import type {
  ListAcademiesQuery,
  ListAcademyInvitationsQuery,
  ListAcademyMembersQuery,
} from "../types/api/academies";
import type {
  ListRefundRequestsQuery,
  ListStaffPurchasesQuery,
} from "../types/api/admin-purchases";
import type { CourseSearchQuery, SearchQuery } from "../types/api/catalogue";
import type { ListCoursesQuery } from "../types/api/courses";
import type { ListGroupsQuery } from "../types/api/groups";
import type { ListPurchasesQuery } from "../types/api/purchases";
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
    list: (query: ListCoursesQuery) =>
      [...queryKeys.courses.lists(), "all", query] as const,
    myList: (query: ListCoursesQuery) =>
      [...queryKeys.courses.lists(), "mine", query] as const,
    academyList: (academyId: string, query: ListCoursesQuery) =>
      [...queryKeys.courses.lists(), academyId, query] as const,
    detail: (id: string) => [...queryKeys.courses.all, "detail", id] as const,
    lecture: (id: string) => [...queryKeys.courses.all, "lecture", id] as const,
  },
  catalogue: {
    all: ["catalogue"] as const,
    courses: (query: CourseSearchQuery) =>
      [...queryKeys.catalogue.all, "courses", query] as const,
    allCourses: (query: CourseSearchQuery) =>
      [...queryKeys.catalogue.all, "courses", "infinite", query] as const,
    course: (id: string) => [...queryKeys.catalogue.all, "course", id] as const,
    teachers: (query: SearchQuery) =>
      [...queryKeys.catalogue.all, "teachers", query] as const,
    allTeachers: (query: SearchQuery) =>
      [...queryKeys.catalogue.all, "teachers", "infinite", query] as const,
    teacher: (id: string) =>
      [...queryKeys.catalogue.all, "teacher", id] as const,
    academies: (query: SearchQuery) =>
      [...queryKeys.catalogue.all, "academies", query] as const,
    allAcademies: (query: SearchQuery) =>
      [...queryKeys.catalogue.all, "academies", "infinite", query] as const,
    academy: (id: string) =>
      [...queryKeys.catalogue.all, "academy", id] as const,
    demoLecture: (id: string) =>
      [...queryKeys.catalogue.all, "demo-lecture", id] as const,
  },
  staffPurchases: {
    all: ["staff-purchases"] as const,
    list: (query: ListStaffPurchasesQuery) =>
      [...queryKeys.staffPurchases.all, "list", query] as const,
    detail: (id: string) =>
      [...queryKeys.staffPurchases.all, "detail", id] as const,
  },
  refundRequests: {
    all: ["refund-requests"] as const,
    list: (query: ListRefundRequestsQuery) =>
      [...queryKeys.refundRequests.all, "list", query] as const,
    detail: (id: string) =>
      [...queryKeys.refundRequests.all, "detail", id] as const,
  },
  purchases: {
    all: ["purchases"] as const,
    lists: () => [...queryKeys.purchases.all, "list"] as const,
    list: (query: ListPurchasesQuery) =>
      [...queryKeys.purchases.lists(), query] as const,
    detail: (id: string) => [...queryKeys.purchases.all, "detail", id] as const,
    pending: (courseId: string) =>
      [...queryKeys.purchases.all, "pending", courseId] as const,
  },
  learning: {
    all: ["learning"] as const,
    viewer: (courseId: string) =>
      [...queryKeys.learning.all, "viewer", courseId] as const,
    saved: () => [...queryKeys.learning.all, "saved"] as const,
    savedIds: () => [...queryKeys.learning.saved(), "ids"] as const,
    savedList: () => [...queryKeys.learning.saved(), "list"] as const,
    savedRow: () => [...queryKeys.learning.saved(), "row"] as const,
    owned: () => [...queryKeys.learning.all, "owned"] as const,
    ownedRow: () => [...queryKeys.learning.owned(), "row"] as const,
    progress: (courseId: string) =>
      [...queryKeys.learning.all, "progress", courseId] as const,
  },
  platformFees: ["platform-fees"] as const,
  uploads: {
    detail: (id: string) => ["uploads", "detail", id] as const,
  },
  invitations: {
    all: ["invitations"] as const,
    lookup: (token: string) =>
      [...queryKeys.invitations.all, "lookup", token] as const,
  },
};
