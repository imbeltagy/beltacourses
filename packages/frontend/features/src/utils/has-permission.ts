import type { Permission } from "../types/api/permissions";
import type { CurrentUser } from "../types/api/users";

/** Mirrors `hasGlobalPermission` in the API. `resource:*` grants every permission of the resource. */
export function hasPermission(
  user: Pick<CurrentUser, "role" | "permissions">,
  permission: Permission,
): boolean {
  const [resource] = permission.split(":");

  return (
    user.role === "super_admin" ||
    user.permissions.includes(permission) ||
    user.permissions.includes(`${resource}:*`)
  );
}
