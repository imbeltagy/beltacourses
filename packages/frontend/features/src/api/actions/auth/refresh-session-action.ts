import { ApiClient } from "@repo/frontend/utils/api-client";
import type { ActionResult } from "../../../types/action";

export async function refreshSessionAction(): Promise<ActionResult> {
  const result = await ApiClient.refreshSession();

  if (!result.success) return { success: false, error: result.error };

  return { success: true };
}
