import { ApiClient } from "@repo/frontend/utils/api-client";
import { deleteCourseByIdEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function deleteCourseAction(
  courseId: string,
): Promise<ActionResult> {
  const result = await ApiClient.delete(deleteCourseByIdEndpoint(courseId));

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
