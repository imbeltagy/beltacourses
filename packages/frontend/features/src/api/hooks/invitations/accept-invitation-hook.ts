"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InvitationTokenRequest } from "../../../types/api/academies";
import { acceptInvitationAction } from "../../actions/invitations/accept-invitation-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useAcceptInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: InvitationTokenRequest) => acceptInvitationAction(data),
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.users.current(),
        });
      }
    },
  });
}
