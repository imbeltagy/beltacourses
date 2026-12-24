import { ApiClient } from "@repo/frontend/utils/api-client";
import { getMyCoursesEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type {
  ListCoursesQuery,
  ListCoursesResponse,
} from "../../../types/api/courses";

export async function listMyCoursesAction(
  query: ListCoursesQuery,
): Promise<DataResult<ListCoursesResponse>> {
  const result = await ApiClient.get<ListCoursesResponse>(
    getMyCoursesEndpoint(),
    { queries: { ...query }, cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
