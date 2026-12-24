"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setCoursePriceAction } from "../../actions/courses/set-course-price-action";
import { refreshCourse } from "./refresh-course";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useSetCoursePrice(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (priceCents: number) =>
      setCoursePriceAction(courseId, priceCents),
    onSuccess: async (result) => {
      if (result.success) await refreshCourse(queryClient, courseId);
    },
  });
}
