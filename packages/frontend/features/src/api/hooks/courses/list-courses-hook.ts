"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListCoursesQuery } from "../../../types/api/courses";
import { unwrap } from "../../../utils/action-error";
import { listCoursesAction } from "../../actions/courses/list-courses-action";
import { queryKeys } from "../../query-keys";

export function useListCourses(query: ListCoursesQuery) {
  return useQuery({
    queryKey: queryKeys.courses.list(query),
    queryFn: () => unwrap(listCoursesAction(query)),
    placeholderData: keepPreviousData,
  });
}
