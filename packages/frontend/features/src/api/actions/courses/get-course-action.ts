import { ApiClient } from "@repo/frontend/utils/api-client";
import { getCourseByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CourseDetails } from "../../../types/api/courses";

export async function getCourseAction(
  courseId: string,
): Promise<DataResult<CourseDetails>> {
  const result = await ApiClient.get<CourseDetails>(
    getCourseByIdEndpoint(courseId),
    { cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
