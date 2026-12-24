import { ApiClient } from "@repo/frontend/utils/api-client";
import { putSavedCourseEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function saveCourseAction(
  courseId: string,
): Promise<ActionResult> {
  const result = await ApiClient.put(putSavedCourseEndpoint(courseId), {});

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
