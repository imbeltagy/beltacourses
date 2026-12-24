import { ApiClient } from "@repo/frontend/utils/api-client";
import { postCloseCourseEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function closeCourseAction(
  courseId: string,
): Promise<ActionResult> {
  const result = await ApiClient.post(postCloseCourseEndpoint(courseId), {});

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
