"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { refreshPurchases } from "./refresh-purchases";
import { requestRefundAction } from "../../actions/purchases/request-refund-action";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useRequestRefund() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { purchaseId: string; reason: string }) =>
      requestRefundAction(input),
    // A refused request can also mean that the page is out of date.
    onSettled: () => refreshPurchases(queryClient),
  });
}
