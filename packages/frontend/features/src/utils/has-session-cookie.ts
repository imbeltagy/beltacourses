import { Cookies, getCookie } from "@repo/frontend/utils/cookies";

/** Server-side: says a session may exist, not that the API still accepts it. */
export async function hasSessionCookie(): Promise<boolean> {
  return Boolean(
    (await getCookie(Cookies.ACCESS_TOKEN)) ||
    (await getCookie(Cookies.REFRESH_TOKEN)),
  );
}
