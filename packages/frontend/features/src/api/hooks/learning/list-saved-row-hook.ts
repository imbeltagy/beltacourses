"use client";

import { useQuery } from "@tanstack/react-query";
import { PROFILE_ROW_LIMIT } from "../../../configs/profile";
import { unwrap } from "../../../utils/action-error";
import { listSavedCoursesAction } from "../../actions/learning/list-saved-courses-action";
import { queryKeys } from "../../query-keys";

/** The latest few, for the profile page. */
export function useListSavedRow() {
  return useQuery({
    queryKey: queryKeys.learning.savedRow(),
    queryFn: () => unwrap(listSavedCoursesAction({ limit: PROFILE_ROW_LIMIT })),
    refetchOnMount: "always",
  });
}
