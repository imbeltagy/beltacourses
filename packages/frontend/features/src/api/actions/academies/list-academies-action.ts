import { ApiClient } from "@repo/frontend/utils/api-client";
import { getAcademiesListEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type {
  ListAcademiesQuery,
  ListAcademiesResponse,
} from "../../../types/api/academies";

export async function listAcademiesAction(
  query: ListAcademiesQuery,
): Promise<DataResult<ListAcademiesResponse>> {
  const result = await ApiClient.get<ListAcademiesResponse>(
    getAcademiesListEndpoint(),
    { queries: { ...query }, cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
