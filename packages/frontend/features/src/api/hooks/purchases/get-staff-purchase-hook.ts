"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getStaffPurchaseAction } from "../../actions/purchases/get-staff-purchase-action";
import { queryKeys } from "../../query-keys";

export function useGetStaffPurchase(purchaseId: string) {
  return useQuery({
    queryKey: queryKeys.staffPurchases.detail(purchaseId),
    queryFn: () => unwrap(getStaffPurchaseAction(purchaseId)),
  });
}
