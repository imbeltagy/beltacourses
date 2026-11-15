import { ApiClient } from "@repo/frontend/utils/api-client";
import { useAuthStore } from "@repo/frontend/utils/auth-store";
import {
  postRegisterEndpoint,
  postSessionLoginEndpoint,
  postSessionModeratorLoginEndpoint,
} from "../configs/endpoints";
import type { ActionResult } from "../types/action";
import type {
  LoginRequest,
  RegisterRequest,
  SessionResponse,
} from "../types/api/auth";

export async function loginAction(data: LoginRequest): Promise<ActionResult> {
  const result = await ApiClient.post<SessionResponse>(
    postSessionLoginEndpoint(),
    data,
    { guest: true },
  );

  if (!result.success) return { success: false, error: result.error };

  useAuthStore.getState().setAccessToken(result.data.access_token);

  return { success: true };
}

export async function registerAction(
  data: RegisterRequest,
): Promise<ActionResult> {
  const body = new FormData();
  body.set("email", data.email);
  body.set("password", data.password);
  body.set("name", data.name);
  body.set("role", data.role);

  const result = await ApiClient.post(postRegisterEndpoint(), body, {
    guest: true,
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

export async function logoutAction(): Promise<ActionResult> {
  await ApiClient.logout();

  return { success: true };
}
