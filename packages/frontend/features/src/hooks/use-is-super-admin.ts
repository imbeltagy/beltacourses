"use client";

import { useGetCurrentUser } from "../api/hooks/users/get-current-user-hook";

/** Only a super admin manages permission groups. `false` until the user is loaded. */
export function useIsSuperAdmin(): boolean {
  const { data: user } = useGetCurrentUser();

  return user?.role === "super_admin";
}
