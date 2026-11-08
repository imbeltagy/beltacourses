"use client";

import { getCurrentUserAction } from "../actions/users-actions";
import type { User } from "../types/api/users";
import { useApi } from "./use-api";

export function useCurrentUser() {
  const { data, loading, error, refetch } = useApi(getCurrentUserAction, []);

  return { user: (data ?? null) as User | null, loading, error, refetch };
}
