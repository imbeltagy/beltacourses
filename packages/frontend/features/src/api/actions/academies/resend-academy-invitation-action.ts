import { ApiClient } from "@repo/frontend/utils/api-client";
import { postResendAcademyInvitationEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function resendAcademyInvitationAction({
  academyId,
  invitationId,
  locale,
}: {
  academyId: string;
  invitationId: string;
  locale: string;
}): Promise<ActionResult> {
  const result = await ApiClient.post(
    postResendAcademyInvitationEndpoint(academyId, invitationId),
    {},
    { headers: { "Accept-Language": locale } },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
