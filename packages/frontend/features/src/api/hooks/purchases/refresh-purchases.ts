import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../query-keys";

/**
 * A purchase changes the purchases, the course page, my courses and the progress. What no page shows
 * now is dropped, so that going back never shows the old state for a moment.
 */
export function refreshPurchases(queryClient: QueryClient) {
  const changed = [queryKeys.purchases.all, queryKeys.learning.all];
  for (const queryKey of changed) {
    queryClient.removeQueries({ queryKey, type: "inactive" });
  }

  return Promise.all(
    changed.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
}
