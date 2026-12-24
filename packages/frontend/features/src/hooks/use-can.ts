"use client";

import { useGetCurrentUser } from "../api/hooks/users/get-current-user-hook";
import type { Permission } from "../types/api/permissions";
import { hasPermission } from "../utils/has-permission";

/** Returns `can(permission)` for the signed-in user. It answers `false` until they are loaded. */
export function useCan() {
  const { data: user } = useGetCurrentUser();

  return (permission: Permission) =>
    user !== undefined && hasPermission(user, permission);
}
