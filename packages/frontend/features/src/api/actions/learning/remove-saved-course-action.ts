import { ApiClient } from "@repo/frontend/utils/api-client";
import { deleteSavedCourseEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function removeSavedCourseAction(
  courseId: string,
): Promise<ActionResult> {
  const result = await ApiClient.delete(deleteSavedCourseEndpoint(courseId));

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
