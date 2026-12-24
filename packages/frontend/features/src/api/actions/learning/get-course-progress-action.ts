import { ApiClient } from "@repo/frontend/utils/api-client";
import { getCourseProgressEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CourseProgress } from "../../../types/api/learning";

export async function getCourseProgressAction(
  courseId: string,
): Promise<DataResult<CourseProgress>> {
  const result = await ApiClient.get<CourseProgress>(
    getCourseProgressEndpoint(courseId),
    { cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
