import { ApiClient } from "@repo/frontend/utils/api-client";
import { getCourseIntroVideoEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Playback } from "../../../types/api/courses";

export async function getPublicIntroVideoAction(
  courseId: string,
): Promise<DataResult<Playback>> {
  const result = await ApiClient.get<Playback>(
    getCourseIntroVideoEndpoint(courseId),
    { guest: true, cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
