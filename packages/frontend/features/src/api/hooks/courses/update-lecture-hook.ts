"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { LectureInput } from "../../../types/api/courses";
import { updateLectureAction } from "../../actions/courses/update-lecture-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useUpdateLecture(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      lectureId,
      input,
    }: {
      lectureId: string;
      input: LectureInput;
    }) => updateLectureAction(lectureId, input),
    onSuccess: (result) => {
      if (!result.success) return;

      queryClient.setQueryData(
        queryKeys.courses.lecture(result.data.id),
        result.data,
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.detail(courseId),
      });
    },
  });
}
