"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListPurchasesQuery } from "../../../types/api/purchases";
import { unwrap } from "../../../utils/action-error";
import { listMyPurchasesAction } from "../../actions/purchases/list-my-purchases-action";
import { queryKeys } from "../../query-keys";

export function useListMyPurchases(
  query: ListPurchasesQuery,
  { enabled = true } = {},
) {
  return useQuery({
    queryKey: queryKeys.purchases.list(query),
    queryFn: () => unwrap(listMyPurchasesAction(query)),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
    enabled,
  });
}
