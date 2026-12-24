"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { approveRefundAction } from "../../actions/refunds/approve-refund-action";
import { refreshRefunds } from "./refresh-refunds";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useApproveRefund(requestId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => approveRefundAction(requestId),
    // A refused request can also mean that another admin was faster.
    onSettled: () => refreshRefunds(queryClient),
  });
}
