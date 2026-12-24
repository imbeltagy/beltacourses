import { ApiClient } from "@repo/frontend/utils/api-client";
import { putCourseOutlineEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";
import type { Outline } from "../../../types/api/courses";

export async function reorderCourseAction(
  courseId: string,
  modules: Outline,
): Promise<ActionResult> {
  const result = await ApiClient.put(putCourseOutlineEndpoint(courseId), {
    modules,
  });

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
