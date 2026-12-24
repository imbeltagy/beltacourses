"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListGroupsQuery } from "../../../types/api/groups";
import { unwrap } from "../../../utils/action-error";
import { listGroupsAction } from "../../actions/groups/list-groups-action";
import { queryKeys } from "../../query-keys";

/** The previous page stays on screen while the next one loads. */
export function useListGroups(query: ListGroupsQuery = {}) {
  return useQuery({
    queryKey: queryKeys.groups.list(query),
    queryFn: () => unwrap(listGroupsAction(query)),
    placeholderData: keepPreviousData,
  });
}
