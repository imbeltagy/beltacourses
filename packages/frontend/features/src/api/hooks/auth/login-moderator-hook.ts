"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { LoginRequest } from "../../../types/api/auth";
import { loginModeratorAction } from "../../actions/auth/login-moderator-action";
import { startSession } from "./start-session";

/** Resolves to the action's result; a failed login is `success: false`, not a throw. */
export function useLoginModerator() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: LoginRequest) => loginModeratorAction(data),
    onSuccess: (result) => {
      if (result.success) startSession(queryClient);
    },
  });
}
