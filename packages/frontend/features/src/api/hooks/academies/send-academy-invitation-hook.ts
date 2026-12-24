"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import type { SendAcademyInvitationInput } from "../../../types/api/academies";
import { sendAcademyInvitationAction } from "../../actions/academies/send-academy-invitation-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useSendAcademyInvitation(academyId: string) {
  const queryClient = useQueryClient();
  const locale = useLocale();

  return useMutation({
    mutationFn: (input: SendAcademyInvitationInput) =>
      sendAcademyInvitationAction({ academyId, input, locale }),
    // A refused request can also mean that the list is out of date.
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.academies.invitationLists(academyId),
      });
    },
  });
}
