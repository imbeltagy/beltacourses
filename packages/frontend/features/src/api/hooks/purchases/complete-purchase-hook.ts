"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { refreshPurchases } from "./refresh-purchases";
import { completePurchaseAction } from "../../actions/purchases/complete-purchase-action";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useCompletePurchase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (purchaseId: string) => completePurchaseAction(purchaseId),
    // A refused request can also mean that the page is out of date.
    onSettled: () => refreshPurchases(queryClient),
  });
}
