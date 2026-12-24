import type { InvitableRole } from "../../types/api/academies";
import type { ListState } from "../../utils/list-query";

/** What the caller may do in an academy. */
export type AcademyAccess = {
  canEdit: boolean;
  /** Sees the tab with the courses of the academy. */
  canReadCourses: boolean;
  canReadMembers: boolean;
  /** Sees every member with their role, status and leaving date. */
  canReadMemberDetails: boolean;
  canReadInvitations: boolean;
  /** The roles whose members and invitations the caller deals with. */
  manageableRoles: readonly InvitableRole[];
  canRemoveMembers: boolean;
  /** Sets the profit share of a teacher, also in an invitation. */
  canSetShare: boolean;
  /** Also covers resending. */
  canSendInvitations: boolean;
  canCancelInvitations: boolean;
};

/** The URL state of the tabs. Each tab checks `role` and `status` itself. */
export type AcademyTabsQuery = ListState & {
  tab?: string;
  role?: string;
  status?: string;
  author_id?: string;
};
