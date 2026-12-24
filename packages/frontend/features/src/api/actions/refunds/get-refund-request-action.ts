import { ApiClient } from "@repo/frontend/utils/api-client";
import { getRefundRequestEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { StaffRefundRequestDetails } from "../../../types/api/admin-purchases";

export async function getRefundRequestAction(
  requestId: string,
): Promise<DataResult<StaffRefundRequestDetails>> {
  const result = await ApiClient.get<StaffRefundRequestDetails>(
    getRefundRequestEndpoint(requestId),
    {
      cache: "no-store",
    },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
