import { ApiClient } from "@repo/frontend/utils/api-client";
import { getUsersListEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type {
  ListUsersQuery,
  ListUsersResponse,
} from "../../../types/api/users";

export async function listUsersAction(
  query: ListUsersQuery = {},
): Promise<DataResult<ListUsersResponse>> {
  const result = await ApiClient.get<ListUsersResponse>(
    getUsersListEndpoint(),
    {
      queries: { ...query },
      // Always fresh: this list is the reason the page was opened, and a stale
      // page after a delete is worse than a round trip.
      cache: "no-store",
    },
  );

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
