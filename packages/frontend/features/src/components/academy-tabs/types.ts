import type { InvitableRole } from "../../types/api/academies";
import type { ListState } from "../../utils/list-query";

/** What the caller may do in an academy. */
export type AcademyAccess = {
  canEdit: boolean;
  /** Sees every member with their role, status and leaving date. */
  canReadMemberDetails: boolean;
  canReadInvitations: boolean;
  /** The roles the caller may invite, and whose members they may remove. */
  manageableRoles: readonly InvitableRole[];
};

/** The URL state of the tabs. Each tab checks `role` and `status` itself. */
export type AcademyTabsQuery = ListState & {
  tab?: string;
  role?: string;
  status?: string;
};
