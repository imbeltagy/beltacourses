import { ApiClient } from "@repo/frontend/utils/api-client";
import { postCompletePurchaseEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Purchase } from "../../../types/api/purchases";

export async function completePurchaseAction(
  purchaseId: string,
): Promise<DataResult<Purchase>> {
  const result = await ApiClient.post<Purchase>(
    postCompletePurchaseEndpoint(purchaseId),
    {},
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
