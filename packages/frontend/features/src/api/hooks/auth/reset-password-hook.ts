"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ResetPasswordRequest } from "../../../types/api/auth";
import { resetPasswordAction } from "../../actions/auth/reset-password-action";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useResetPassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ResetPasswordRequest) => resetPasswordAction(data),
    onSuccess: (result) => {
      // Nothing cached belongs to the new session.
      if (result.success) queryClient.clear();
    },
  });
}
