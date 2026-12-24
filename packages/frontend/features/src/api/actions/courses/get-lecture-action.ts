import { ApiClient } from "@repo/frontend/utils/api-client";
import { getLectureByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Lecture } from "../../../types/api/courses";

export async function getLectureAction(
  lectureId: string,
): Promise<DataResult<Lecture>> {
  const result = await ApiClient.get<Lecture>(
    getLectureByIdEndpoint(lectureId),
    { cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
