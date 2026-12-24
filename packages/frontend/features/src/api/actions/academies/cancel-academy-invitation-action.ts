import { ApiClient } from "@repo/frontend/utils/api-client";
import { deleteAcademyInvitationEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function cancelAcademyInvitationAction(
  academyId: string,
  invitationId: string,
): Promise<ActionResult> {
  const result = await ApiClient.delete(
    deleteAcademyInvitationEndpoint(academyId, invitationId),
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
