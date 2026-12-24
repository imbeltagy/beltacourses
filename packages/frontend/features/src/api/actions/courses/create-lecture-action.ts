import { ApiClient } from "@repo/frontend/utils/api-client";
import { postCreateLectureEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Lecture, LectureInput } from "../../../types/api/courses";

export async function createLectureAction(
  moduleId: string,
  input: LectureInput,
): Promise<DataResult<Lecture>> {
  const result = await ApiClient.post<Lecture>(
    postCreateLectureEndpoint(moduleId),
    input,
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
