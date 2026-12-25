"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getSavedCourseIdsAction } from "../../actions/learning/get-saved-course-ids-action";
import { queryKeys } from "../../query-keys";

/** One answer for every heart on the page. */
export function useGetSavedCourseIds() {
  return useQuery({
    queryKey: queryKeys.learning.savedIds(),
    queryFn: () => unwrap(getSavedCourseIdsAction()),
    staleTime: 60_000,
    // Another tab can change it.
    refetchOnWindowFocus: "always",
  });
}
