import { ApiClient } from "@repo/frontend/utils/api-client";
import { getUserByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { User } from "../../../types/api/users";

export async function getUserAction(id: string): Promise<DataResult<User>> {
  const result = await ApiClient.get<User>(getUserByIdEndpoint(id), {
    cache: "no-store",
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
