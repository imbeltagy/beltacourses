"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { LectureInput } from "../../../types/api/courses";
import { createLectureAction } from "../../actions/courses/create-lecture-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useCreateLecture(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      moduleId,
      input,
    }: {
      moduleId: string;
      input: LectureInput;
    }) => createLectureAction(moduleId, input),
    // Awaited, so the outline holds the lecture before the URL names it.
    onSuccess: async (result) => {
      if (!result.success) return;

      queryClient.setQueryData(
        queryKeys.courses.lecture(result.data.id),
        result.data,
      );
      await queryClient.invalidateQueries({
        queryKey: queryKeys.courses.detail(courseId),
      });
    },
  });
}
