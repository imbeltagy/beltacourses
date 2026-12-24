"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { resendAcademyInvitationAction } from "../../actions/academies/resend-academy-invitation-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useResendAcademyInvitation(academyId: string) {
  const queryClient = useQueryClient();
  const locale = useLocale();

  return useMutation({
    mutationFn: (invitationId: string) =>
      resendAcademyInvitationAction({ academyId, invitationId, locale }),
    // A refused request can also mean that the list is out of date.
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.academies.invitationLists(academyId),
      });
    },
  });
}
