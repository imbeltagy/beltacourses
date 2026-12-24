import { ApiClient } from "@repo/frontend/utils/api-client";
import { postForgotPasswordEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";
import type { ForgotPasswordRequest } from "../../../types/api/auth";

export async function forgotPasswordAction(
  data: ForgotPasswordRequest,
  locale: string,
): Promise<ActionResult> {
  const result = await ApiClient.post(postForgotPasswordEndpoint(), data, {
    guest: true,
    headers: { "Accept-Language": locale },
  });

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
