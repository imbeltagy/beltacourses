"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateCourseInput } from "../../../types/api/courses";
import { createCourseAction } from "../../actions/courses/create-course-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useCreateCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateCourseInput) => createCourseAction(input),
    onSuccess: (result) => {
      if (!result.success) return;

      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.lists(),
      });
    },
  });
}
