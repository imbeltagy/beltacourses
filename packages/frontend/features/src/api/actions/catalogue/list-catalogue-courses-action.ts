import { ApiClient } from "@repo/frontend/utils/api-client";
import { getCatalogueCoursesEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Paginated } from "../../../types/api/common";
import type {
  CatalogueCourse,
  CourseSearchQuery,
} from "../../../types/api/catalogue";

export async function listCatalogueCoursesAction(
  query: CourseSearchQuery,
): Promise<DataResult<Paginated<CatalogueCourse>>> {
  const result = await ApiClient.get<Paginated<CatalogueCourse>>(
    getCatalogueCoursesEndpoint(),
    { guest: true, cache: "no-store", queries: { ...query } },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
