"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getCourseProgressAction } from "../../actions/learning/get-course-progress-action";
import { queryKeys } from "../../query-keys";

export function useGetCourseProgress(
  courseId: string,
  { enabled = true } = {},
) {
  return useQuery({
    queryKey: queryKeys.learning.progress(courseId),
    queryFn: () => unwrap(getCourseProgressAction(courseId)),
    // Another tab can change it.
    refetchOnWindowFocus: true,
    enabled,
  });
}
