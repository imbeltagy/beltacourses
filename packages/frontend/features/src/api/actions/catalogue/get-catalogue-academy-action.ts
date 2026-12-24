import { ApiClient } from "@repo/frontend/utils/api-client";
import { getCatalogueAcademyEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CatalogueAcademyDetails } from "../../../types/api/catalogue";

export async function getCatalogueAcademyAction(
  academyId: string,
): Promise<DataResult<CatalogueAcademyDetails>> {
  const result = await ApiClient.get<CatalogueAcademyDetails>(
    getCatalogueAcademyEndpoint(academyId),
    { guest: true, cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
