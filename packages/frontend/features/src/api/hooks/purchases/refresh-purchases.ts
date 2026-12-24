import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../query-keys";

/** A purchase changes the purchases, the course page, my courses and the progress. */
export function refreshPurchases(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.purchases.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.learning.all }),
  ]);
}
