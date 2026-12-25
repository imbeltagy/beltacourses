import { ApiClient } from "@repo/frontend/utils/api-client";
import { getStaffPurchaseEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { StaffPurchaseDetails } from "../../../types/api/admin-purchases";

export async function getStaffPurchaseAction(
  purchaseId: string,
): Promise<DataResult<StaffPurchaseDetails>> {
  const result = await ApiClient.get<StaffPurchaseDetails>(
    getStaffPurchaseEndpoint(purchaseId),
    {
      cache: "no-store",
    },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
