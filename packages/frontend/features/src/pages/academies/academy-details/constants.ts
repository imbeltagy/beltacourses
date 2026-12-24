import type { AcademyAccess } from "../../../components/academy-tabs/types";
import type { AcademyRole } from "../../../types/api/academies";
import type { ApiErrorCode } from "../../../types/api/errors";

export const ACADEMY_NOT_FOUND: ApiErrorCode = "ACADEMY_NOT_FOUND";
export const FORBIDDEN: ApiErrorCode = "FORBIDDEN";

/** What each role may do, as the API's academy policy grants it. */
export const ACADEMY_ACCESS: Record<AcademyRole, AcademyAccess> = {
  owner: {
    canEdit: true,
    canReadCourses: true,
    canReadMembers: true,
    canReadMemberDetails: true,
    canReadInvitations: true,
    manageableRoles: ["academy_moderator", "teacher"],
    canRemoveMembers: true,
    canSetShare: true,
    canSendInvitations: true,
    canCancelInvitations: true,
  },
  academy_moderator: {
    canEdit: false,
    canReadCourses: true,
    canReadMembers: true,
    canReadMemberDetails: true,
    canReadInvitations: true,
    manageableRoles: ["teacher"],
    canRemoveMembers: true,
    canSetShare: true,
    canSendInvitations: true,
    canCancelInvitations: true,
  },
  teacher: {
    canEdit: false,
    canReadCourses: true,
    canReadMembers: true,
    canReadMemberDetails: false,
    canReadInvitations: false,
    manageableRoles: [],
    canRemoveMembers: false,
    canSetShare: false,
    canSendInvitations: false,
    canCancelInvitations: false,
  },
};
