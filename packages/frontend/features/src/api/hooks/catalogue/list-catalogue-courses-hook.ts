"use client";

import { useQuery } from "@tanstack/react-query";
import type { CourseSearchQuery } from "../../../types/api/catalogue";
import { unwrap } from "../../../utils/action-error";
import { listCatalogueCoursesAction } from "../../actions/catalogue/list-catalogue-courses-action";
import { queryKeys } from "../../query-keys";

export function useListCatalogueCourses(
  query: CourseSearchQuery,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.catalogue.courses(query),
    queryFn: () => unwrap(listCatalogueCoursesAction(query)),
    enabled,
  });
}
