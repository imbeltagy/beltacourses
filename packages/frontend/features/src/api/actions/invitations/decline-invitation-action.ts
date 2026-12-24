import { ApiClient } from "@repo/frontend/utils/api-client";
import { postDeclineInvitationEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";
import type { InvitationTokenRequest } from "../../../types/api/academies";

export async function declineInvitationAction(
  data: InvitationTokenRequest,
): Promise<ActionResult> {
  const result = await ApiClient.post(postDeclineInvitationEndpoint(), data);

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
