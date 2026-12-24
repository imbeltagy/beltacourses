import { ApiClient } from "@repo/frontend/utils/api-client";
import { deleteMyAcademyMembershipEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function leaveAcademyAction(
  academyId: string,
  locale: string,
): Promise<ActionResult> {
  const result = await ApiClient.delete(
    deleteMyAcademyMembershipEndpoint(academyId),
    { headers: { "Accept-Language": locale } },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
