import { ApiClient } from "@repo/frontend/utils/api-client";
import { deleteModuleByIdEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function deleteModuleAction(
  moduleId: string,
): Promise<ActionResult> {
  const result = await ApiClient.delete(deleteModuleByIdEndpoint(moduleId));

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
