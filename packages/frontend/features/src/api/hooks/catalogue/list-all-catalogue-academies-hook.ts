"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import type { SearchQuery } from "../../../types/api/catalogue";
import { unwrap } from "../../../utils/action-error";
import { listCatalogueAcademiesAction } from "../../actions/catalogue/list-catalogue-academies-action";
import { queryKeys } from "../../query-keys";
import { toNextPage, uniqueById } from "../../utils/pages";

/** Page after page, for a list that loads more while it is scrolled. */
export function useListAllCatalogueAcademies(query: SearchQuery) {
  return useInfiniteQuery({
    queryKey: queryKeys.catalogue.allAcademies(query),
    queryFn: ({ pageParam }) =>
      unwrap(listCatalogueAcademiesAction({ ...query, page: pageParam })),
    initialPageParam: 1,
    getNextPageParam: toNextPage,
    select: ({ pages }) => uniqueById(pages.flatMap((page) => page.data)),
  });
}
