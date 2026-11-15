import { ApiClient } from "@repo/frontend/utils/api-client";
import { getGroupByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Group } from "../../../types/api/groups";

export async function getGroupAction(id: string): Promise<DataResult<Group>> {
  const result = await ApiClient.get<Group>(getGroupByIdEndpoint(id), {
    cache: "no-store",
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
