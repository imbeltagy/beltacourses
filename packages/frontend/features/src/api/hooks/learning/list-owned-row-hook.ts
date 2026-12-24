"use client";

import { useQuery } from "@tanstack/react-query";
import { PROFILE_ROW_LIMIT } from "../../../configs/profile";
import { unwrap } from "../../../utils/action-error";
import { listOwnedCoursesAction } from "../../actions/learning/list-owned-courses-action";
import { queryKeys } from "../../query-keys";

/** The latest few, for the profile page. */
export function useListOwnedRow() {
  return useQuery({
    queryKey: queryKeys.learning.ownedRow(),
    queryFn: () => unwrap(listOwnedCoursesAction({ limit: PROFILE_ROW_LIMIT })),
    refetchOnMount: "always",
  });
}
