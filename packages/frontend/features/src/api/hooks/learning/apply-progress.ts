"use client";

import { useQueryClient } from "@tanstack/react-query";
import type { DataResult } from "../../../types/action";
import type { CourseProgress } from "../../../types/api/learning";
import { queryKeys } from "../../query-keys";

/** The answer holds the new progress. A refusal means access changed, so it is asked again. */
export function useApplyProgress(courseId: string) {
  const queryClient = useQueryClient();

  return (result: DataResult<CourseProgress>) => {
    if (!result.success) {
      return queryClient.invalidateQueries({
        queryKey: queryKeys.learning.all,
      });
    }
    queryClient.setQueryData(
      queryKeys.learning.progress(courseId),
      result.data,
    );

    return queryClient.invalidateQueries({
      queryKey: queryKeys.learning.owned(),
    });
  };
}
