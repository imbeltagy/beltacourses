import { ApiClient } from "@repo/frontend/utils/api-client";
import { getMyProfileEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { User } from "../../../types/api/users";

export async function getCurrentUserAction(): Promise<DataResult<User>> {
  const result = await ApiClient.get<User>(getMyProfileEndpoint());

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
