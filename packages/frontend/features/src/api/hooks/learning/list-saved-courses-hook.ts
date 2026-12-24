"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { listSavedCoursesAction } from "../../actions/learning/list-saved-courses-action";
import { queryKeys } from "../../query-keys";
import { toNextPage, uniqueById } from "../../utils/pages";

export function useListSavedCourses() {
  return useInfiniteQuery({
    queryKey: queryKeys.learning.savedList(),
    queryFn: ({ pageParam }) =>
      unwrap(listSavedCoursesAction({ page: pageParam, limit: 24 })),
    initialPageParam: 1,
    getNextPageParam: toNextPage,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    select: ({ pages }) => uniqueById(pages.flatMap((page) => page.data)),
  });
}
