"use client";

import { useQuery } from "@tanstack/react-query";
import type { SearchQuery } from "../../../types/api/catalogue";
import { unwrap } from "../../../utils/action-error";
import { listCatalogueAcademiesAction } from "../../actions/catalogue/list-catalogue-academies-action";
import { queryKeys } from "../../query-keys";

export function useListCatalogueAcademies(
  query: SearchQuery,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.catalogue.academies(query),
    queryFn: () => unwrap(listCatalogueAcademiesAction(query)),
    enabled,
  });
}
