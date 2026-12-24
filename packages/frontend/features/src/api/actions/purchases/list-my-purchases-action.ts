import { ApiClient } from "@repo/frontend/utils/api-client";
import { getMyPurchasesEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Paginated } from "../../../types/api/common";
import type {
  ListPurchasesQuery,
  Purchase,
} from "../../../types/api/purchases";

export async function listMyPurchasesAction(
  query: ListPurchasesQuery,
): Promise<DataResult<Paginated<Purchase>>> {
  const result = await ApiClient.get<Paginated<Purchase>>(
    getMyPurchasesEndpoint(),
    { cache: "no-store", queries: { ...query } },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
