"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListCoursesQuery } from "../../../types/api/courses";
import { unwrap } from "../../../utils/action-error";
import { listAcademyCoursesAction } from "../../actions/courses/list-academy-courses-action";
import { queryKeys } from "../../query-keys";

export function useListAcademyCourses(
  academyId: string,
  query: ListCoursesQuery,
) {
  return useQuery({
    queryKey: queryKeys.courses.academyList(academyId, query),
    queryFn: () => unwrap(listAcademyCoursesAction(academyId, query)),
    placeholderData: keepPreviousData,
  });
}
