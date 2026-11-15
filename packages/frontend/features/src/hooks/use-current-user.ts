"use client";

import { getCurrentUserAction } from "../api/actions/users/get-current-user-action";
import type { User } from "../types/api/users";
import { useApi } from "./use-api";

export function useCurrentUser() {
  const { data, loading, error, refetch } = useApi(getCurrentUserAction, []);

  return { user: (data ?? null) as User | null, loading, error, refetch };
}
