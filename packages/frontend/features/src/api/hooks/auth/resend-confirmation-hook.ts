"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { resendConfirmationAction } from "../../actions/auth/resend-confirmation-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useResendConfirmation() {
  const queryClient = useQueryClient();
  const locale = useLocale();

  return useMutation({
    mutationFn: () => resendConfirmationAction(locale),
    onSuccess: (result) => {
      // The API also answers success, without an email, to a user who has
      // already confirmed somewhere else.
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.users.current(),
        });
      }
    },
  });
}
