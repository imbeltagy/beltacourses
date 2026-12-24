import { ApiClient } from "@repo/frontend/utils/api-client";
import { postAcceptInvitationEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";
import type { InvitationTokenRequest } from "../../../types/api/academies";

export async function acceptInvitationAction(
  data: InvitationTokenRequest,
): Promise<ActionResult> {
  const result = await ApiClient.post(postAcceptInvitationEndpoint(), data);

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
