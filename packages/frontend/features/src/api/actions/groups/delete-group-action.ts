import { ApiClient } from "@repo/frontend/utils/api-client";
import { deleteGroupByIdEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function deleteGroupAction(id: string): Promise<ActionResult> {
  const result = await ApiClient.delete(deleteGroupByIdEndpoint(id));

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true };
}
