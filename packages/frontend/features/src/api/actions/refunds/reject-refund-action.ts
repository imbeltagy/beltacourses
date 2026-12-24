import { ApiClient } from "@repo/frontend/utils/api-client";
import { postRejectRefundEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function rejectRefundAction(
  requestId: string,
  reason: string,
): Promise<ActionResult> {
  const result = await ApiClient.post(postRejectRefundEndpoint(requestId), {
    reason,
  });

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
