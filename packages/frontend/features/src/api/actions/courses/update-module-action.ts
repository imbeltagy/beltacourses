import { ApiClient } from "@repo/frontend/utils/api-client";
import { patchModuleByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CourseModule, ModuleInput } from "../../../types/api/courses";

export async function updateModuleAction(
  moduleId: string,
  input: ModuleInput,
): Promise<DataResult<CourseModule>> {
  const result = await ApiClient.patch<CourseModule>(
    patchModuleByIdEndpoint(moduleId),
    input,
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
