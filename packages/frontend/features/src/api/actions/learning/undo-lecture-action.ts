import { ApiClient } from "@repo/frontend/utils/api-client";
import { deleteLectureCompletionEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CourseProgress } from "../../../types/api/learning";

export async function undoLectureAction(
  lectureId: string,
): Promise<DataResult<CourseProgress>> {
  const result = await ApiClient.delete<CourseProgress>(
    deleteLectureCompletionEndpoint(lectureId),
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
