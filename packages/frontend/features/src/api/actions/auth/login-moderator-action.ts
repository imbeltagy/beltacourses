import { ApiClient } from "@repo/frontend/utils/api-client";
import { useAuthStore } from "@repo/frontend/utils/auth-store";
import { postSessionModeratorLoginEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";
import type { LoginRequest, SessionResponse } from "../../../types/api/auth";

export async function loginModeratorAction(
  data: LoginRequest,
): Promise<ActionResult> {
  const result = await ApiClient.post<SessionResponse>(
    postSessionModeratorLoginEndpoint(),
    data,
    { guest: true },
  );

  if (!result.success) return { success: false, error: result.error };

  useAuthStore.getState().setAccessToken(result.data.access_token);

  return { success: true };
}
