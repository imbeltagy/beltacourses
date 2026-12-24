import { ApiClient } from "@repo/frontend/utils/api-client";
import type { ActionResult } from "../../../types/action";
import type { LoginRequest } from "../../../types/api/auth";
import { loginAction } from "../auth/login-action";

/** Register returns the new user profile, not tokens, so the sign-in is a second request. */
export async function registerAndLogin({
  endpoint,
  body,
  credentials,
  locale,
}: {
  endpoint: string;
  body: FormData;
  credentials: LoginRequest;
  locale: string;
}): Promise<ActionResult> {
  const result = await ApiClient.post(endpoint, body, {
    guest: true,
    headers: { "Accept-Language": locale },
  });

  if (!result.success) return { success: false, error: result.error };

  const session = await loginAction(credentials);

  if (!session.success) {
    return { success: false, error: "ACCOUNT_CREATED_LOGIN_FAILED" };
  }

  return { success: true };
}
