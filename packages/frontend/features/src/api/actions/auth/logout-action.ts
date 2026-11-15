import { ApiClient } from "@repo/frontend/utils/api-client";
import type { ActionResult } from "../../../types/action";

export async function logoutAction(): Promise<ActionResult> {
  await ApiClient.logout();

  return { success: true };
}
