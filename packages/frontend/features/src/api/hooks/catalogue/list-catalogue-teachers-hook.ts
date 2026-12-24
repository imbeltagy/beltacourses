"use client";

import { useQuery } from "@tanstack/react-query";
import type { SearchQuery } from "../../../types/api/catalogue";
import { unwrap } from "../../../utils/action-error";
import { listCatalogueTeachersAction } from "../../actions/catalogue/list-catalogue-teachers-action";
import { queryKeys } from "../../query-keys";

export function useListCatalogueTeachers(
  query: SearchQuery,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.catalogue.teachers(query),
    queryFn: () => unwrap(listCatalogueTeachersAction(query)),
    enabled,
  });
}
