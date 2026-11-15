"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getGroupAction } from "../../actions/groups/get-group-action";
import { queryKeys } from "../../query-keys";

export function useGetGroup(id: string) {
  return useQuery({
    queryKey: queryKeys.groups.detail(id),
    queryFn: () => unwrap(getGroupAction(id)),
  });
}
