"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cancelAcademyInvitationAction } from "../../actions/academies/cancel-academy-invitation-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useCancelAcademyInvitation(academyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) =>
      cancelAcademyInvitationAction(academyId, invitationId),
    // A refused request can also mean that the list is out of date.
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.academies.invitationLists(academyId),
      });
    },
  });
}
