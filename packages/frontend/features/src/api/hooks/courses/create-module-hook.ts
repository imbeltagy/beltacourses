"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ModuleInput } from "../../../types/api/courses";
import { createModuleAction } from "../../actions/courses/create-module-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useCreateModule(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ModuleInput) => createModuleAction(courseId, input),
    onSuccess: (result) => {
      if (!result.success) return;

      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.detail(courseId),
      });
    },
  });
}
