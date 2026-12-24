import { ApiClient } from "@repo/frontend/utils/api-client";
import { postCheckEmailEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";
import type { CheckEmailRequest } from "../../../types/api/auth";

/** Succeeds when the email is free to register with. */
export async function checkEmailAction(
  data: CheckEmailRequest,
): Promise<ActionResult> {
  const result = await ApiClient.post(postCheckEmailEndpoint(), data, {
    guest: true,
  });

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
