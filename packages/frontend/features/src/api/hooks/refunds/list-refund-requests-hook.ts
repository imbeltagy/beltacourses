"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListRefundRequestsQuery } from "../../../types/api/admin-purchases";
import { unwrap } from "../../../utils/action-error";
import { listRefundRequestsAction } from "../../actions/refunds/list-refund-requests-action";
import { queryKeys } from "../../query-keys";

export function useListRefundRequests(query: ListRefundRequestsQuery) {
  return useQuery({
    queryKey: queryKeys.refundRequests.list(query),
    queryFn: () => unwrap(listRefundRequestsAction(query)),
    placeholderData: keepPreviousData,
  });
}
