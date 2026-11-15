import { ApiClient } from "@repo/frontend/utils/api-client";
import { patchGroupByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Group, UpdateGroupInput } from "../../../types/api/groups";

export async function updateGroupAction(
  id: string,
  input: UpdateGroupInput,
): Promise<DataResult<Group>> {
  const result = await ApiClient.patch<Group>(
    patchGroupByIdEndpoint(id),
    input,
  );

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
