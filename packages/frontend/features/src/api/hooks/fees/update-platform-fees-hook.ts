"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { PlatformFees } from "../../../types/api/fees";
import { updatePlatformFeesAction } from "../../actions/fees/update-platform-fees-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useUpdatePlatformFees() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (fees: PlatformFees) => updatePlatformFeesAction(fees),
    onSuccess: (result) => {
      if (!result.success) return;

      queryClient.setQueryData(queryKeys.platformFees, result.data);
    },
  });
}
