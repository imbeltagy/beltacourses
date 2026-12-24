"use client";

import { useGetCurrentUser } from "../api/hooks/users/get-current-user-hook";
import type { Permission } from "../types/api/permissions";
import { hasPermission } from "../utils/has-permission";

/** Whether the signed-in user holds a permission. `false` until they are loaded. */
export function useCan(permission: Permission): boolean {
  const { data: user } = useGetCurrentUser();

  return user !== undefined && hasPermission(user, permission);
}
