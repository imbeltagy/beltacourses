"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateCourseInput } from "../../../types/api/courses";
import { updateCourseAction } from "../../actions/courses/update-course-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useUpdateCourse(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateCourseInput) =>
      updateCourseAction(courseId, input),
    // Awaited, so the page shows the saved values when the form closes.
    onSuccess: async (result) => {
      if (!result.success) return;

      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.lists(),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.courses.detail(courseId),
      });
    },
  });
}
