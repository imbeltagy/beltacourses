import { ApiClient } from "@repo/frontend/utils/api-client";
import { deleteAcademyMemberEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function removeAcademyMemberAction({
  academyId,
  userId,
  locale,
}: {
  academyId: string;
  userId: string;
  locale: string;
}): Promise<ActionResult> {
  const result = await ApiClient.delete(
    deleteAcademyMemberEndpoint(academyId, userId),
    { headers: { "Accept-Language": locale } },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
