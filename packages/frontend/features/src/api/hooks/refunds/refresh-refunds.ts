import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../query-keys";

/** A decision shows on the request, in every tab, and on the purchase. */
export function refreshRefunds(queryClient: QueryClient) {
  void queryClient.invalidateQueries({
    queryKey: queryKeys.staffPurchases.all,
  });
  return queryClient.invalidateQueries({
    queryKey: queryKeys.refundRequests.all,
  });
}
