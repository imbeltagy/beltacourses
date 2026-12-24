import type { AcademyAccess } from "../../../components/academy-tabs/types";
import type { AcademyRole } from "../../../types/api/academies";
import type { ApiErrorCode } from "../../../types/api/errors";

export const ACADEMY_NOT_FOUND: ApiErrorCode = "ACADEMY_NOT_FOUND";
export const FORBIDDEN: ApiErrorCode = "FORBIDDEN";

/** What each role may do, as the API's academy policy grants it. */
export const ACADEMY_ACCESS: Record<AcademyRole, AcademyAccess> = {
  owner: {
    canEdit: true,
    canReadMemberDetails: true,
    canReadInvitations: true,
    manageableRoles: ["academy_moderator", "teacher"],
  },
  academy_moderator: {
    canEdit: false,
    canReadMemberDetails: true,
    canReadInvitations: true,
    manageableRoles: ["teacher"],
  },
  teacher: {
    canEdit: false,
    canReadMemberDetails: false,
    canReadInvitations: false,
    manageableRoles: [],
  },
};
