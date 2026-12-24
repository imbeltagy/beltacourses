import { ApiClient } from "@repo/frontend/utils/api-client";
import { putLectureCompletionEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CourseProgress } from "../../../types/api/learning";

export async function completeLectureAction(
  lectureId: string,
): Promise<DataResult<CourseProgress>> {
  const result = await ApiClient.put<CourseProgress>(
    putLectureCompletionEndpoint(lectureId),
    {},
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
