"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { RegisterRequest } from "../../../types/api/auth";
import { registerAction } from "../../actions/auth/register-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failed register is `success: false`, not a throw. */
export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: RegisterRequest) => registerAction(data),
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.users.current(),
        });
      }
    },
  });
}
