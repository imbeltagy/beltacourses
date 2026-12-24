import { ApiClient } from "@repo/frontend/utils/api-client";
import { getAcademyByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { AcademyDetails } from "../../../types/api/academies";

export async function getAcademyAction(
  id: string,
): Promise<DataResult<AcademyDetails>> {
  const result = await ApiClient.get<AcademyDetails>(
    getAcademyByIdEndpoint(id),
    { cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
