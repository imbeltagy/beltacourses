"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { logoutAction } from "../../actions/auth/logout-action";

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => logoutAction(),
    // Nothing cached belongs to the next session.
    onSuccess: () => queryClient.clear(),
  });
}
