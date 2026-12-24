"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getCourseViewerAction } from "../../actions/learning/get-course-viewer-action";
import { queryKeys } from "../../query-keys";

export function useGetCourseViewer(courseId: string, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.learning.viewer(courseId),
    queryFn: () => unwrap(getCourseViewerAction(courseId)),
    // Another tab can change it.
    refetchOnWindowFocus: true,
    enabled,
  });
}
