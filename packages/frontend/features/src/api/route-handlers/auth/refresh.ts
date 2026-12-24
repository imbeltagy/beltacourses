import { ClientErrorCode } from "@repo/frontend/utils/api-client";
import { Cookies, getCookie } from "@repo/frontend/utils/cookies";
import { postRefreshEndpoint } from "../../../configs/endpoints";
import type { RefreshResponse } from "../../../types/api/auth";
import { apiFetch } from "../utils/api-fetch";
import { forwardedJsonHeaders } from "../utils/forwarded-headers";
import {
  NO_STORE,
  endSession,
  errorResponse,
  isSuccess,
  sessionResponse,
  storeSession,
} from "../utils/session";

export async function POST(request: Request): Promise<Response> {
  const refreshToken = await getCookie(Cookies.REFRESH_TOKEN);

  if (!refreshToken) {
    await endSession(request);
    return Response.json(
      { code: 401, error: ClientErrorCode.NO_REFRESH_TOKEN },
      { status: 401, headers: NO_STORE },
    );
  }

  const result = await apiFetch(postRefreshEndpoint(), {
    method: "POST",
    headers: forwardedJsonHeaders(request),
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  if (!isSuccess(result)) {
    if (result.status === 401) await endSession(request);
    return errorResponse(result);
  }

  const tokens = result.payload as RefreshResponse;
  await storeSession(tokens);
  return sessionResponse(tokens);
}
