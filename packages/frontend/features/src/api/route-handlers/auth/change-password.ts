import { postChangePasswordEndpoint } from "../../../configs/endpoints";
import type {
  ChangePasswordRequest,
  LoginResponse,
} from "../../../types/api/auth";
import { apiFetch } from "../utils/api-fetch";
import { forwardedJsonHeaders } from "../utils/forwarded-headers";
import {
  errorResponse,
  isSuccess,
  sessionResponse,
  storeSession,
} from "../utils/session";

/**
 * Takes the access token from the `Authorization` header, not the cookie, so an
 * expired one returns a 401 that `ApiClient` answers with a refresh and a replay.
 */
export async function POST(request: Request): Promise<Response> {
  const body = (await request.json()) as ChangePasswordRequest;

  const result = await apiFetch(postChangePasswordEndpoint(), {
    method: "POST",
    headers: {
      ...forwardedJsonHeaders(request),
      Authorization: request.headers.get("authorization") ?? "",
    },
    body: JSON.stringify({
      old_password: body.old_password,
      new_password: body.new_password,
      logout_other_sessions: body.logout_other_sessions,
    }),
  });

  if (!isSuccess(result)) return errorResponse(result);

  // The API already replaced the calling session, so there is none to end.
  const tokens = result.payload as LoginResponse;
  await storeSession(tokens);
  return sessionResponse(tokens);
}
