import { ApiClient } from "@repo/frontend/utils/api-client";
import { postCreateCourseEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Course, CreateCourseInput } from "../../../types/api/courses";

export async function createCourseAction(
  input: CreateCourseInput,
): Promise<DataResult<Course>> {
  const result = await ApiClient.post<Course>(
    postCreateCourseEndpoint(),
    input,
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
