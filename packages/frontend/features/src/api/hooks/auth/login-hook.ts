"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { LoginRequest } from "../../../types/api/auth";
import { loginAction } from "../../actions/auth/login-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failed login is `success: false`, not a throw. */
export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: LoginRequest) => loginAction(data),
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.users.current(),
        });
      }
    },
  });
}
