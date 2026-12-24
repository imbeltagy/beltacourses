import { NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { CURRENT_PATH_HEADER } from "./current-path-header";
import { routing } from "./routing";

const handleI18n = createMiddleware(routing);

/**
 * Redirects `/login` to `/<locale>/login` and keeps the `NEXT_LOCALE` cookie in
 * step. Tells server components the current path, which Next does not give to
 * layouts. Apps re-export it as `src/proxy.ts` and declare their own `config`
 * matcher there — Next reads that statically, so it cannot be re-exported.
 */
export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const headers = new Headers(request.headers);
  headers.set(CURRENT_PATH_HEADER, `${pathname}${search}`);

  return handleI18n(new NextRequest(request, { headers }));
}
