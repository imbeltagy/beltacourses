"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteLectureAction } from "../../actions/courses/delete-lecture-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useDeleteLecture(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (lectureId: string) => deleteLectureAction(lectureId),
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
