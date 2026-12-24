import type { AcademyAccess } from "../../../components/academy-tabs/types";
import { INVITABLE_ROLES } from "../../../types/api/academies";
import type { Permission } from "../../../types/api/permissions";
import type { CurrentUser } from "../../../types/api/users";
import { hasPermission } from "../../../utils/has-permission";

export function toAcademyAccess(admin: CurrentUser): AcademyAccess {
  const can = (permission: Permission) => hasPermission(admin, permission);

  return {
    canEdit: can("academies:update"),
    // The admin app lists courses on their own page.
    canReadCourses: false,
    canReadMembers: can("academies:read_members"),
    canReadMemberDetails: true,
    canReadInvitations: can("academies:read_invitations"),
    manageableRoles: INVITABLE_ROLES,
    canRemoveMembers: can("academies:remove_member"),
    canSetShare: can("academies:set_profit_share"),
    canSendInvitations: can("academies:send_invitation"),
    canCancelInvitations: can("academies:cancel_invitation"),
  };
}
