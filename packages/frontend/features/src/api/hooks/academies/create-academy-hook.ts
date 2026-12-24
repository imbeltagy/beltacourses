"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateAcademyInput } from "../../../types/api/academies";
import { createAcademyAction } from "../../actions/academies/create-academy-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useCreateAcademy() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateAcademyInput) => createAcademyAction(input),
    onSuccess: (result) => {
      if (result.success) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.users.current(),
        });
      }
    },
  });
}
