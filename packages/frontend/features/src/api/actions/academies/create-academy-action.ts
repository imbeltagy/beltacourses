import { ApiClient } from "@repo/frontend/utils/api-client";
import { postCreateAcademyEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Academy, CreateAcademyInput } from "../../../types/api/academies";
import { toFormData } from "../../../utils/to-form-data";

export async function createAcademyAction(
  input: CreateAcademyInput,
): Promise<DataResult<Academy>> {
  const result = await ApiClient.post<Academy>(
    postCreateAcademyEndpoint(),
    toFormData({ ...input }),
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
