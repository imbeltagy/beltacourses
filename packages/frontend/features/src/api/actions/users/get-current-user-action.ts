import { ApiClient } from "@repo/frontend/utils/api-client";
import { getMyProfileEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { UserDetails } from "../../../types/api/users";

export async function getCurrentUserAction(): Promise<DataResult<UserDetails>> {
  const result = await ApiClient.get<UserDetails>(getMyProfileEndpoint());

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
