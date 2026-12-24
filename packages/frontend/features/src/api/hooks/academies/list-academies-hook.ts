"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListAcademiesQuery } from "../../../types/api/academies";
import { unwrap } from "../../../utils/action-error";
import { listAcademiesAction } from "../../actions/academies/list-academies-action";
import { queryKeys } from "../../query-keys";

/** The previous page stays on screen while the next one loads. `enabled: false` skips the request. */
export function useListAcademies(
  query: ListAcademiesQuery,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.academies.list(query),
    queryFn: () => unwrap(listAcademiesAction(query)),
    placeholderData: keepPreviousData,
    enabled,
  });
}
