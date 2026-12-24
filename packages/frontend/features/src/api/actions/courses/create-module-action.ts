import { ApiClient } from "@repo/frontend/utils/api-client";
import { postCreateModuleEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CourseModule, ModuleInput } from "../../../types/api/courses";

export async function createModuleAction(
  courseId: string,
  input: ModuleInput,
): Promise<DataResult<CourseModule>> {
  const result = await ApiClient.post<CourseModule>(
    postCreateModuleEndpoint(courseId),
    input,
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
