import { ApiClient } from "@repo/frontend/utils/api-client";
import { postConfirmEmailEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";
import type { ConfirmEmailRequest } from "../../../types/api/auth";

export async function confirmEmailAction(
  data: ConfirmEmailRequest,
): Promise<ActionResult> {
  const result = await ApiClient.post(postConfirmEmailEndpoint(), data, {
    guest: true,
  });

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
