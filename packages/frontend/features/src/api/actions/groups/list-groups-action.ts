import { ApiClient } from "@repo/frontend/utils/api-client";
import { getGroupsListEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type {
  ListGroupsQuery,
  ListGroupsResponse,
} from "../../../types/api/groups";

export async function listGroupsAction(
  query: ListGroupsQuery = {},
): Promise<DataResult<ListGroupsResponse>> {
  const result = await ApiClient.get<ListGroupsResponse>(
    getGroupsListEndpoint(),
    {
      queries: { ...query },
      cache: "no-store",
    },
  );

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
