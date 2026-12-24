import { ApiClient } from "@repo/frontend/utils/api-client";
import { getUserByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { UserDetails } from "../../../types/api/users";

export async function getUserAction(
  id: string,
): Promise<DataResult<UserDetails>> {
  const result = await ApiClient.get<UserDetails>(getUserByIdEndpoint(id), {
    cache: "no-store",
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
