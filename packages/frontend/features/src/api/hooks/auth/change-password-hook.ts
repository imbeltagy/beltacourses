"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ChangePasswordRequest } from "../../../types/api/auth";
import { changePasswordAction } from "../../actions/auth/change-password-action";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useChangePassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ChangePasswordRequest) => changePasswordAction(data),
    onSuccess: (result) => {
      // Nothing cached belongs to the new session.
      if (result.success) queryClient.clear();
    },
  });
}
