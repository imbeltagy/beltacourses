"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import type { RegisterInvitationRequest } from "../../../types/api/auth";
import type { ApiErrorCode } from "../../../types/api/errors";
import { registerInvitationAction } from "../../actions/auth/register-invitation-action";
import { queryKeys } from "../../query-keys";

const OUTDATED_LOOKUP_ERRORS: string[] = [
  "INVALID_INVITATION_TOKEN",
  "EMAIL_ALREADY_EXISTS",
] satisfies ApiErrorCode[];

/** Resolves to the action's result; a failed register is `success: false`, not a throw. */
export function useRegisterInvitation() {
  const queryClient = useQueryClient();
  const locale = useLocale();

  return useMutation({
    mutationFn: (data: RegisterInvitationRequest) =>
      registerInvitationAction(data, locale),
    onSuccess: async (result, { invitation_token }) => {
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.users.current(),
        });
        return;
      }

      // Awaited, so the form stays pending until the page knows what changed.
      if (OUTDATED_LOOKUP_ERRORS.includes(result.error)) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.invitations.lookup(invitation_token),
        });
      }
    },
  });
}
