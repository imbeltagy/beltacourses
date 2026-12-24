import { ApiClient } from "@repo/frontend/utils/api-client";
import { patchAcademyByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Academy, UpdateAcademyInput } from "../../../types/api/academies";
import { toFormData } from "../../../utils/to-form-data";

export async function updateAcademyAction(
  id: string,
  input: UpdateAcademyInput,
): Promise<DataResult<Academy>> {
  const result = await ApiClient.patch<Academy>(
    patchAcademyByIdEndpoint(id),
    toFormData({ ...input }),
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
