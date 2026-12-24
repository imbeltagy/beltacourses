import { ApiClient } from "@repo/frontend/utils/api-client";
import { getAcademyCoursesEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type {
  ListCoursesQuery,
  ListCoursesResponse,
} from "../../../types/api/courses";

export async function listAcademyCoursesAction(
  academyId: string,
  query: ListCoursesQuery,
): Promise<DataResult<ListCoursesResponse>> {
  const result = await ApiClient.get<ListCoursesResponse>(
    getAcademyCoursesEndpoint(academyId),
    { queries: { ...query }, cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
