"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { setProfitShareAction } from "../../actions/academies/set-profit-share-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useSetProfitShare(academyId: string) {
  const queryClient = useQueryClient();
  const locale = useLocale();

  return useMutation({
    mutationFn: ({
      userId,
      profitShare,
    }: {
      userId: string;
      profitShare: number;
    }) => setProfitShareAction({ academyId, userId, profitShare, locale }),
    onSuccess: (result) => {
      if (!result.success) return;

      void queryClient.invalidateQueries({
        queryKey: queryKeys.academies.memberLists(academyId),
      });
      // A first share can make a draft publishable.
      void queryClient.invalidateQueries({ queryKey: queryKeys.courses.all });
    },
  });
}
