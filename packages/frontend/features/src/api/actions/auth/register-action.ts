import { ApiClient } from "@repo/frontend/utils/api-client";
import { postRegisterEndpoint } from "../../../configs/endpoints";
import type { ActionResult } from "../../../types/action";
import type { RegisterRequest } from "../../../types/api/auth";
import { loginAction } from "./login-action";

export async function registerAction(
  data: RegisterRequest,
  locale: string,
): Promise<ActionResult> {
  const body = new FormData();
  body.set("email", data.email);
  body.set("password", data.password);
  body.set("name", data.name);
  body.set("role", data.role);

  const result = await ApiClient.post(postRegisterEndpoint(), body, {
    guest: true,
    headers: { "Accept-Language": locale },
  });

  if (!result.success) return { success: false, error: result.error };

  // Register returns the new user profile, not tokens — log in immediatly after
  const session = await loginAction({
    email: data.email,
    password: data.password,
  });

  if (!session.success) {
    return { success: false, error: "ACCOUNT_CREATED_LOGIN_FAILED" };
  }

  return { success: true };
}
