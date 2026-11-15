import { ApiClient } from "@repo/frontend/utils/api-client";
import { putUserGroupEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { User } from "../../../types/api/users";

export async function assignUserToGroupAction(
  groupId: string,
  userId: string,
): Promise<DataResult<User>> {
  const result = await ApiClient.put<User>(putUserGroupEndpoint(userId), {
    group_id: groupId,
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
