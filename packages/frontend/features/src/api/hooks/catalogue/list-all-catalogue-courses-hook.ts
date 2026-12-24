"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import type { CourseSearchQuery } from "../../../types/api/catalogue";
import { unwrap } from "../../../utils/action-error";
import { listCatalogueCoursesAction } from "../../actions/catalogue/list-catalogue-courses-action";
import { queryKeys } from "../../query-keys";
import { toNextPage, uniqueById } from "../../utils/pages";

/** Page after page, for a list that loads more while it is scrolled. */
export function useListAllCatalogueCourses(query: CourseSearchQuery) {
  return useInfiniteQuery({
    queryKey: queryKeys.catalogue.allCourses(query),
    queryFn: ({ pageParam }) =>
      unwrap(listCatalogueCoursesAction({ ...query, page: pageParam })),
    initialPageParam: 1,
    getNextPageParam: toNextPage,
    select: ({ pages }) => uniqueById(pages.flatMap((page) => page.data)),
  });
}
