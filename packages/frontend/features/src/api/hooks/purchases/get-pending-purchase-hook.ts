"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getPendingPurchaseAction } from "../../actions/purchases/get-pending-purchase-action";
import { queryKeys } from "../../query-keys";

export function useGetPendingPurchase(
  courseId: string,
  { enabled = true } = {},
) {
  return useQuery({
    queryKey: queryKeys.purchases.pending(courseId),
    queryFn: () => unwrap(getPendingPurchaseAction(courseId)),
    // Another tab can change it.
    refetchOnWindowFocus: true,
    enabled,
  });
}
