"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListStaffPurchasesQuery } from "../../../types/api/admin-purchases";
import { unwrap } from "../../../utils/action-error";
import { listStaffPurchasesAction } from "../../actions/purchases/list-staff-purchases-action";
import { queryKeys } from "../../query-keys";

export function useListStaffPurchases(query: ListStaffPurchasesQuery) {
  return useQuery({
    queryKey: queryKeys.staffPurchases.list(query),
    queryFn: () => unwrap(listStaffPurchasesAction(query)),
    placeholderData: keepPreviousData,
  });
}
