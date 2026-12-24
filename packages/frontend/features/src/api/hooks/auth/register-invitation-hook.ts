"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import type { RegisterInvitationRequest } from "../../../types/api/auth";
import { registerInvitationAction } from "../../actions/auth/register-invitation-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failed register is `success: false`, not a throw. */
export function useRegisterInvitation() {
  const queryClient = useQueryClient();
  const locale = useLocale();

  return useMutation({
    mutationFn: (data: RegisterInvitationRequest) =>
      registerInvitationAction(data, locale),
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.users.current(),
        });
      }
    },
  });
}
