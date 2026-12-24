import { ApiClient } from "@repo/frontend/utils/api-client";
import { getCourseViewerEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CourseViewer } from "../../../types/api/learning";

export async function getCourseViewerAction(
  courseId: string,
): Promise<DataResult<CourseViewer>> {
  const result = await ApiClient.get<CourseViewer>(
    getCourseViewerEndpoint(courseId),
    { cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
