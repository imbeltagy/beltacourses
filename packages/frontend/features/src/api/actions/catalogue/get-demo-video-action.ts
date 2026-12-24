import { ApiClient } from "@repo/frontend/utils/api-client";
import { getLectureVideoEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Playback } from "../../../types/api/courses";

export async function getDemoVideoAction(
  lectureId: string,
): Promise<DataResult<Playback>> {
  const result = await ApiClient.get<Playback>(
    getLectureVideoEndpoint(lectureId),
    { guest: true, cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
