import { ApiClient } from "@repo/frontend/utils/api-client";
import { patchCourseByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Course, UpdateCourseInput } from "../../../types/api/courses";

export async function updateCourseAction(
  courseId: string,
  input: UpdateCourseInput,
): Promise<DataResult<Course>> {
  const result = await ApiClient.patch<Course>(
    patchCourseByIdEndpoint(courseId),
    input,
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
