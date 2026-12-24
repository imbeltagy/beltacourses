import { ApiClient } from "@repo/frontend/utils/api-client";
import { getPendingPurchaseEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Purchase } from "../../../types/api/purchases";

export async function getPendingPurchaseAction(
  courseId: string,
): Promise<DataResult<{ purchase: Purchase | null }>> {
  const result = await ApiClient.get<{ purchase: Purchase | null }>(
    getPendingPurchaseEndpoint(courseId),
    { cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
