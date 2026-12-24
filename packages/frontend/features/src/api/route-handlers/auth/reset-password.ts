import { postResetPasswordEndpoint } from "../../../configs/endpoints";
import type {
  LoginResponse,
  ResetPasswordRequest,
} from "../../../types/api/auth";
import { apiFetch } from "../utils/api-fetch";
import { forwardedJsonHeaders } from "../utils/forwarded-headers";
import {
  endSession,
  errorResponse,
  isSuccess,
  sessionResponse,
  storeSession,
} from "../utils/session";

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json()) as ResetPasswordRequest;

  const result = await apiFetch(postResetPasswordEndpoint(), {
    method: "POST",
    headers: forwardedJsonHeaders(request),
    body: JSON.stringify({
      token: body.token,
      new_password: body.new_password,
      logout_other_sessions: body.logout_other_sessions,
    }),
  });

  if (!isSuccess(result)) return errorResponse(result);

  // The browser may still hold a session, possibly of another user.
  await endSession(request);

  const tokens = result.payload as LoginResponse;
  await storeSession(tokens);
  return sessionResponse(tokens);
}
