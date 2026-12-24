import { ApiClient } from "@repo/frontend/utils/api-client";
import { postPublishCourseEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function publishCourseAction(
  courseId: string,
): Promise<ActionResult> {
  const result = await ApiClient.post(postPublishCourseEndpoint(courseId), {});

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
