import { ApiClient } from "@repo/frontend/utils/api-client";
import { getRefundRequestsEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type {
  ListRefundRequestsQuery,
  ListRefundRequestsResponse,
} from "../../../types/api/admin-purchases";

export async function listRefundRequestsAction(
  query: ListRefundRequestsQuery,
): Promise<DataResult<ListRefundRequestsResponse>> {
  const result = await ApiClient.get<ListRefundRequestsResponse>(
    getRefundRequestsEndpoint(),
    {
      queries: { ...query },
      cache: "no-store",
    },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
