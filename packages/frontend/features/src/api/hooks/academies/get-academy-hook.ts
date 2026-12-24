"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getAcademyAction } from "../../actions/academies/get-academy-action";
import { queryKeys } from "../../query-keys";

/** `enabled: false` skips the request. */
export function useGetAcademy(
  id: string,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.academies.detail(id),
    queryFn: () => unwrap(getAcademyAction(id)),
    enabled,
    // Someone who left the academy must not see a cached copy.
    gcTime: 0,
  });
}
