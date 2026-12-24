"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ModuleInput } from "../../../types/api/courses";
import { updateModuleAction } from "../../actions/courses/update-module-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useUpdateModule(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      moduleId,
      input,
    }: {
      moduleId: string;
      input: ModuleInput;
    }) => updateModuleAction(moduleId, input),
    onSuccess: (result) => {
      if (!result.success) return;

      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.detail(courseId),
      });
    },
  });
}
