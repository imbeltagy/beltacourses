"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { removeAcademyMemberAction } from "../../actions/academies/remove-academy-member-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useRemoveAcademyMember(academyId: string) {
  const queryClient = useQueryClient();
  const locale = useLocale();

  return useMutation({
    mutationFn: (userId: string) =>
      removeAcademyMemberAction({ academyId, userId, locale }),
    // A refused request can also mean that the list is out of date.
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.academies.memberLists(academyId),
      });
    },
  });
}
