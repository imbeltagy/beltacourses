"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateAcademyInput } from "../../../types/api/academies";
import { updateAcademyAction } from "../../actions/academies/update-academy-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useUpdateAcademy(academyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateAcademyInput) =>
      updateAcademyAction(academyId, input),
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.academies.detail(academyId),
        });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.academies.lists(),
        });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.users.current(),
        });
      }
    },
  });
}
