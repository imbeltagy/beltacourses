"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteModuleAction } from "../../actions/courses/delete-module-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useDeleteModule(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (moduleId: string) => deleteModuleAction(moduleId),
    onSuccess: (result) => {
      if (!result.success) return;

      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.detail(courseId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.lists(),
      });
    },
  });
}
