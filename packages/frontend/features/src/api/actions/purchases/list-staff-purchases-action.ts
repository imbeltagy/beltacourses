import { ApiClient } from "@repo/frontend/utils/api-client";
import { getStaffPurchasesEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type {
  ListStaffPurchasesQuery,
  ListStaffPurchasesResponse,
} from "../../../types/api/admin-purchases";

export async function listStaffPurchasesAction(
  query: ListStaffPurchasesQuery,
): Promise<DataResult<ListStaffPurchasesResponse>> {
  const result = await ApiClient.get<ListStaffPurchasesResponse>(
    getStaffPurchasesEndpoint(),
    {
      queries: { ...query },
      cache: "no-store",
    },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
