"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { rejectRefundAction } from "../../actions/refunds/reject-refund-action";
import { refreshRefunds } from "./refresh-refunds";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useRejectRefund(requestId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reason: string) => rejectRefundAction(requestId, reason),
    // A refused request can also mean that another admin was faster.
    onSettled: () => refreshRefunds(queryClient),
  });
}
