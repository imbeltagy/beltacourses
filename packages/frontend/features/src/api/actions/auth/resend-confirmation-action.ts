import { ApiClient } from "@repo/frontend/utils/api-client";
import { postResendConfirmationEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function resendConfirmationAction(
  locale: string,
): Promise<ActionResult> {
  const result = await ApiClient.post(
    postResendConfirmationEndpoint(),
    {},
    { headers: { "Accept-Language": locale } },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
