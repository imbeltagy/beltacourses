import { ApiClient } from "@repo/frontend/utils/api-client";
import { getSavedCourseIdsEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";

export async function getSavedCourseIdsAction(): Promise<DataResult<string[]>> {
  const result = await ApiClient.get<{ course_ids: string[] }>(
    getSavedCourseIdsEndpoint(),
    { cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data.course_ids };
}
