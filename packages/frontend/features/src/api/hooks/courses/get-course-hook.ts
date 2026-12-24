"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getCourseAction } from "../../actions/courses/get-course-action";
import { queryKeys } from "../../query-keys";

export function useGetCourse(courseId: string, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.courses.detail(courseId),
    queryFn: () => unwrap(getCourseAction(courseId)),
    enabled,
  });
}
