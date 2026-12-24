"use client";

import { useQuery } from "@tanstack/react-query";
import type { CatalogueCourse } from "../../../types/api/catalogue";
import { unwrap } from "../../../utils/action-error";
import { listSavedCoursesAction } from "../../actions/learning/list-saved-courses-action";
import { queryKeys } from "../../query-keys";
import { uniqueById } from "../../utils/pages";

/** The API says which courses are saved only by listing them, so all pages are read. */
async function listAll() {
  const courses: CatalogueCourse[] = [];
  for (let page = 1; ; page++) {
    const { data, meta } = await unwrap(
      listSavedCoursesAction({ page, limit: 100 }),
    );
    courses.push(...data);
    if (meta.page * meta.limit >= meta.total) return uniqueById(courses);
  }
}

export function useListSavedCourses({ enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.learning.saved(),
    queryFn: listAll,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    enabled,
  });
}
