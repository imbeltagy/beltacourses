import { ApiClient } from "@repo/frontend/utils/api-client";
import { deleteLectureByIdEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function deleteLectureAction(
  lectureId: string,
): Promise<ActionResult> {
  const result = await ApiClient.delete(deleteLectureByIdEndpoint(lectureId));

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
