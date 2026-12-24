import { ApiClient } from "@repo/frontend/utils/api-client";
import { getMyProfileEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CurrentUser } from "../../../types/api/users";

export async function getCurrentUserAction(): Promise<DataResult<CurrentUser>> {
  const result = await ApiClient.get<CurrentUser>(getMyProfileEndpoint());

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
