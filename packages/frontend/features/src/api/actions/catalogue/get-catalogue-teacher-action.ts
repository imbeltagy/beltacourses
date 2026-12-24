import { ApiClient } from "@repo/frontend/utils/api-client";
import { getCatalogueTeacherEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CatalogueTeacher } from "../../../types/api/catalogue";

export async function getCatalogueTeacherAction(
  teacherId: string,
): Promise<DataResult<CatalogueTeacher>> {
  const result = await ApiClient.get<CatalogueTeacher>(
    getCatalogueTeacherEndpoint(teacherId),
    { guest: true, cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
