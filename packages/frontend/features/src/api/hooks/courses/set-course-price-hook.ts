"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setCoursePriceAction } from "../../actions/courses/set-course-price-action";
import { queryKeys } from "../../query-keys";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useSetCoursePrice(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (priceCents: number) =>
      setCoursePriceAction(courseId, priceCents),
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
