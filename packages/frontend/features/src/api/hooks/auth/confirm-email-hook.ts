"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ConfirmEmailRequest } from "../../../types/api/auth";
import { confirmEmailAction } from "../../actions/auth/confirm-email-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useConfirmEmail() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ConfirmEmailRequest) => confirmEmailAction(data),
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.users.current(),
        });
      }
    },
  });
}
