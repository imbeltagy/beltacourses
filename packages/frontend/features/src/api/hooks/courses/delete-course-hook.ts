"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteCourseAction } from "../../actions/courses/delete-course-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useDeleteCourse(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => deleteCourseAction(courseId),
    onSuccess: (result) => {
      if (!result.success) return;

      // The page that shows it is still mounted, so a refetch of it would answer "not found".
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.lists(),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.catalogue.all });
    },
  });
}
