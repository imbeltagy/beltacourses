"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../query-keys";
import { refreshPurchases } from "./refresh-purchases";
import { buyCourseAction } from "../../actions/purchases/buy-course-action";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useBuyCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (courseId: string) => buyCourseAction(courseId),
    // A refused request can also mean that the page is out of date.
    onSettled: (result, _error, courseId) =>
      Promise.all([
        refreshPurchases(queryClient),
        !result?.success &&
          queryClient.invalidateQueries({
            queryKey: queryKeys.catalogue.course(courseId),
          }),
      ]),
  });
}
