"use client";

import { useMutation } from "@tanstack/react-query";
import { refreshSessionAction } from "../../actions/auth/refresh-session-action";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useRefreshSession() {
  return useMutation({ mutationFn: () => refreshSessionAction() });
}
