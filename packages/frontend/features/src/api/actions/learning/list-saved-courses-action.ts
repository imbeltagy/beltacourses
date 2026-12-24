import { ApiClient } from "@repo/frontend/utils/api-client";
import { getSavedCoursesEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Paginated, PaginationQuery } from "../../../types/api/common";
import type { CatalogueCourse } from "../../../types/api/catalogue";

export async function listSavedCoursesAction(
  query: PaginationQuery,
): Promise<DataResult<Paginated<CatalogueCourse>>> {
  const result = await ApiClient.get<Paginated<CatalogueCourse>>(
    getSavedCoursesEndpoint(),
    { cache: "no-store", queries: { ...query } },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
