"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import type { RegisterAcademyRequest } from "../../../types/api/auth";
import { registerAcademyAction } from "../../actions/auth/register-academy-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failed register is `success: false`, not a throw. */
export function useRegisterAcademy() {
  const queryClient = useQueryClient();
  const locale = useLocale();

  return useMutation({
    mutationFn: (data: RegisterAcademyRequest) =>
      registerAcademyAction(data, locale),
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.users.current(),
        });
      }
    },
  });
}
