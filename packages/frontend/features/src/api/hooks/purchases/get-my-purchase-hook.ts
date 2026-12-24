"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getMyPurchaseAction } from "../../actions/purchases/get-my-purchase-action";
import { queryKeys } from "../../query-keys";

export function useGetMyPurchase(purchaseId: string) {
  return useQuery({
    queryKey: queryKeys.purchases.detail(purchaseId),
    queryFn: () => unwrap(getMyPurchaseAction(purchaseId)),
    // Another tab can change it.
    refetchOnWindowFocus: true,
  });
}
