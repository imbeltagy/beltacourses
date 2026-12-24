import { ApiClient } from "@repo/frontend/utils/api-client";
import { patchLectureByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Lecture, LectureInput } from "../../../types/api/courses";

export async function updateLectureAction(
  lectureId: string,
  input: LectureInput,
): Promise<DataResult<Lecture>> {
  const result = await ApiClient.patch<Lecture>(
    patchLectureByIdEndpoint(lectureId),
    input,
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
