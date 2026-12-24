import { ApiClient } from "@repo/frontend/utils/api-client";
import { getCatalogueAcademiesEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Paginated } from "../../../types/api/common";
import type {
  CatalogueAcademy,
  SearchQuery,
} from "../../../types/api/catalogue";

export async function listCatalogueAcademiesAction(
  query: SearchQuery,
): Promise<DataResult<Paginated<CatalogueAcademy>>> {
  const result = await ApiClient.get<Paginated<CatalogueAcademy>>(
    getCatalogueAcademiesEndpoint(),
    { guest: true, cache: "no-store", queries: { ...query } },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
