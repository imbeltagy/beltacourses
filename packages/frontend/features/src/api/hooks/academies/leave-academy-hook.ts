"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { leaveAcademyAction } from "../../actions/academies/leave-academy-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useLeaveAcademy(academyId: string) {
  const queryClient = useQueryClient();
  const locale = useLocale();

  return useMutation({
    mutationFn: () => leaveAcademyAction(academyId, locale),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.users.current(),
      });
      // A refused request can also mean that the academy is out of date.
      if (!result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.academies.detail(academyId),
        });
      }
    },
  });
}
