import { ApiClient } from "@repo/frontend/utils/api-client";
import { postSendAcademyInvitationEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";
import type { SendAcademyInvitationInput } from "../../../types/api/academies";

export async function sendAcademyInvitationAction({
  academyId,
  input,
  locale,
}: {
  academyId: string;
  input: SendAcademyInvitationInput;
  locale: string;
}): Promise<ActionResult> {
  const result = await ApiClient.post(
    postSendAcademyInvitationEndpoint(academyId),
    input,
    { headers: { "Accept-Language": locale } },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
