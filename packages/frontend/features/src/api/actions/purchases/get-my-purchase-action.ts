import { ApiClient } from "@repo/frontend/utils/api-client";
import { getMyPurchaseEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { PurchaseDetails } from "../../../types/api/purchases";

export async function getMyPurchaseAction(
  purchaseId: string,
): Promise<DataResult<PurchaseDetails>> {
  const result = await ApiClient.get<PurchaseDetails>(
    getMyPurchaseEndpoint(purchaseId),
    { cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
