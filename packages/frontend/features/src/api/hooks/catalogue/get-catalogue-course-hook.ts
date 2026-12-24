"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getCatalogueCourseAction } from "../../actions/catalogue/get-catalogue-course-action";
import { queryKeys } from "../../query-keys";

export function useGetCatalogueCourse(
  courseId: string,
  { enabled = true } = {},
) {
  return useQuery({
    queryKey: queryKeys.catalogue.course(courseId),
    queryFn: () => unwrap(getCatalogueCourseAction(courseId)),
    enabled,
  });
}
