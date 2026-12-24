"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ApiErrorCode } from "../../../types/api/errors";
import { errorCode } from "../../../utils/action-error";
import { queryKeys } from "../../query-keys";

const FORBIDDEN: ApiErrorCode = "FORBIDDEN";

/**
 * A refused list means that the caller lost their place or role in the academy
 * after the page loaded, so the academy and the account menu are out of date.
 */
export function useRefreshRefusedAcademy(academyId: string, error: unknown) {
  const queryClient = useQueryClient();
  const isRefused = errorCode(error) === FORBIDDEN;

  useEffect(() => {
    if (!isRefused) return;

    void queryClient.invalidateQueries({
      queryKey: queryKeys.academies.detail(academyId),
    });
    void queryClient.invalidateQueries({ queryKey: queryKeys.users.current() });
  }, [academyId, isRefused, queryClient]);
}
