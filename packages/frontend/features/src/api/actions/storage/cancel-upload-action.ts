import { ApiClient } from "@repo/frontend/utils/api-client";
import { deleteUploadByIdEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";

export async function cancelUploadAction(id: string): Promise<ActionResult> {
  const result = await ApiClient.delete(deleteUploadByIdEndpoint(id));

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
