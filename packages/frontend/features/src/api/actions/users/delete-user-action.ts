import { ApiClient } from "@repo/frontend/utils/api-client";
import { deleteUserByIdEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function deleteUserAction(id: string): Promise<ActionResult> {
  const result = await ApiClient.delete(deleteUserByIdEndpoint(id));

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true };
}
