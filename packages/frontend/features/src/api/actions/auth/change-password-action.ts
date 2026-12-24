import { ApiClient } from "@repo/frontend/utils/api-client";
import { useAuthStore } from "@repo/frontend/utils/auth-store";
import { postSessionChangePasswordEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";
import type {
  ChangePasswordRequest,
  SessionResponse,
} from "../../../types/api/auth";

export async function changePasswordAction(
  data: ChangePasswordRequest,
): Promise<ActionResult> {
  const result = await ApiClient.post<SessionResponse>(
    postSessionChangePasswordEndpoint(),
    data,
  );

  if (!result.success) return { success: false, error: result.error };

  useAuthStore.getState().setAccessToken(result.data.access_token);

  return { success: true };
}
