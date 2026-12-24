import { ApiClient } from "@repo/frontend/utils/api-client";
import { getAcademyInvitationsEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type {
  ListAcademyInvitationsQuery,
  ListAcademyInvitationsResponse,
} from "../../../types/api/academies";

export async function listAcademyInvitationsAction(
  academyId: string,
  query: ListAcademyInvitationsQuery,
): Promise<DataResult<ListAcademyInvitationsResponse>> {
  const result = await ApiClient.get<ListAcademyInvitationsResponse>(
    getAcademyInvitationsEndpoint(academyId),
    { queries: { ...query }, cache: "no-store" },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
