import { ApiClient } from "@repo/frontend/utils/api-client";
import { getOwnedCoursesEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Paginated, PaginationQuery } from "../../../types/api/common";
import type { OwnedCourse } from "../../../types/api/learning";

export async function listOwnedCoursesAction(
  query: PaginationQuery,
): Promise<DataResult<Paginated<OwnedCourse>>> {
  const result = await ApiClient.get<Paginated<OwnedCourse>>(
    getOwnedCoursesEndpoint(),
    { cache: "no-store", queries: { ...query } },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
