import { ApiClient } from "@repo/frontend/utils/api-client";
import { getAcademyMembersEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type {
  ListAcademyMembersQuery,
  ListAcademyMembersResponse,
} from "../../../types/api/academies";

export async function listAcademyMembersAction(
  academyId: string,
  query: ListAcademyMembersQuery,
): Promise<DataResult<ListAcademyMembersResponse>> {
  const result = await ApiClient.get<ListAcademyMembersResponse>(
    getAcademyMembersEndpoint(academyId),
    { queries: { ...query }, cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
