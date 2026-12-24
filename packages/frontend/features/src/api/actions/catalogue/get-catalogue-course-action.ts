import { ApiClient } from "@repo/frontend/utils/api-client";
import { getCatalogueCourseEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CatalogueCourseDetails } from "../../../types/api/catalogue";

export async function getCatalogueCourseAction(
  courseId: string,
): Promise<DataResult<CatalogueCourseDetails>> {
  const result = await ApiClient.get<CatalogueCourseDetails>(
    getCatalogueCourseEndpoint(courseId),
    { guest: true, cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
