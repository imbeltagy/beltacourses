import { ApiClient } from "@repo/frontend/utils/api-client";
import { deletePublishCourseEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function unpublishCourseAction(
  courseId: string,
): Promise<ActionResult> {
  const result = await ApiClient.delete(deletePublishCourseEndpoint(courseId));

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
