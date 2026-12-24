import { ApiClient } from "@repo/frontend/utils/api-client";
import { getCatalogueTeachersEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Paginated } from "../../../types/api/common";
import type {
  CatalogueTeacher,
  SearchQuery,
} from "../../../types/api/catalogue";

export async function listCatalogueTeachersAction(
  query: SearchQuery,
): Promise<DataResult<Paginated<CatalogueTeacher>>> {
  const result = await ApiClient.get<Paginated<CatalogueTeacher>>(
    getCatalogueTeachersEndpoint(),
    { guest: true, cache: "no-store", queries: { ...query } },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
