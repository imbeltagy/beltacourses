"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { listOwnedCoursesAction } from "../../actions/learning/list-owned-courses-action";
import { queryKeys } from "../../query-keys";
import { toNextPage, uniqueById } from "../../utils/pages";

export function useListOwnedCourses({ enabled = true } = {}) {
  return useInfiniteQuery({
    queryKey: queryKeys.learning.owned(),
    enabled,
    queryFn: ({ pageParam }) =>
      unwrap(listOwnedCoursesAction({ page: pageParam, limit: 24 })),
    initialPageParam: 1,
    getNextPageParam: toNextPage,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    select: ({ pages }) => ({
      courses: uniqueById(pages.flatMap((page) => page.data)),
      total: pages[0]?.meta.total ?? 0,
    }),
  });
}
