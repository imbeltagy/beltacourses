import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../query-keys";

/** A price or status change shows on the course, in the lists and in the catalogue. */
export function refreshCourse(queryClient: QueryClient, courseId: string) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.courses.lists() });
  void queryClient.invalidateQueries({ queryKey: queryKeys.catalogue.all });
  return queryClient.invalidateQueries({
    queryKey: queryKeys.courses.detail(courseId),
  });
}
