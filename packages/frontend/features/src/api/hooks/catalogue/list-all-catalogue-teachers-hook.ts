"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import type { SearchQuery } from "../../../types/api/catalogue";
import { unwrap } from "../../../utils/action-error";
import { listCatalogueTeachersAction } from "../../actions/catalogue/list-catalogue-teachers-action";
import { queryKeys } from "../../query-keys";
import { toNextPage, uniqueById } from "../../utils/pages";

/** Page after page, for a list that loads more while it is scrolled. */
export function useListAllCatalogueTeachers(query: SearchQuery) {
  return useInfiniteQuery({
    queryKey: queryKeys.catalogue.allTeachers(query),
    queryFn: ({ pageParam }) =>
      unwrap(listCatalogueTeachersAction({ ...query, page: pageParam })),
    initialPageParam: 1,
    getNextPageParam: toNextPage,
    select: ({ pages }) => uniqueById(pages.flatMap((page) => page.data)),
  });
}
