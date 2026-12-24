"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListCoursesQuery } from "../../../types/api/courses";
import { unwrap } from "../../../utils/action-error";
import { listMyCoursesAction } from "../../actions/courses/list-my-courses-action";
import { queryKeys } from "../../query-keys";

export function useListMyCourses(query: ListCoursesQuery) {
  return useQuery({
    queryKey: queryKeys.courses.myList(query),
    queryFn: () => unwrap(listMyCoursesAction(query)),
    placeholderData: keepPreviousData,
  });
}
