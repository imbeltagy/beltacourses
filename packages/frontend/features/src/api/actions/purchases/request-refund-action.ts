import { ApiClient } from "@repo/frontend/utils/api-client";
import { postRefundRequestEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function requestRefundAction({
  purchaseId,
  reason,
}: {
  purchaseId: string;
  reason: string;
}): Promise<ActionResult> {
  const result = await ApiClient.post(postRefundRequestEndpoint(purchaseId), {
    reason,
  });

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
