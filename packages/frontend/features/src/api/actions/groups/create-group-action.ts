import { ApiClient } from "@repo/frontend/utils/api-client";
import { postCreateGroupEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CreateGroupInput, Group } from "../../../types/api/groups";

export async function createGroupAction(
  input: CreateGroupInput,
): Promise<DataResult<Group>> {
  const result = await ApiClient.post<Group>(postCreateGroupEndpoint(), input);

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
