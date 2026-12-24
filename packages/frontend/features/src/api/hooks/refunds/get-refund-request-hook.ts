"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getRefundRequestAction } from "../../actions/refunds/get-refund-request-action";
import { queryKeys } from "../../query-keys";

export function useGetRefundRequest(requestId: string) {
  return useQuery({
    queryKey: queryKeys.refundRequests.detail(requestId),
    queryFn: () => unwrap(getRefundRequestAction(requestId)),
  });
}
