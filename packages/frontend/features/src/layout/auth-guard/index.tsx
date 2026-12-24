import type { ReactNode } from "react";
import { headers } from "next/headers";
import { CURRENT_PATH_HEADER } from "@repo/frontend/i18n/current-path-header";
import { redirect } from "@repo/frontend/i18n/navigation";
import type { Locale } from "@repo/frontend/i18n/routing";
import { hasSessionCookie } from "../../utils/has-session-cookie";
import { withQuery } from "../../utils/with-query";

export async function AuthGuard({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  if (!(await hasSessionCookie())) {
    const currentPath = (await headers()).get(CURRENT_PATH_HEADER) ?? undefined;

    redirect({
      href: withQuery("/login", { redirect_to: currentPath }),
      locale,
    });
  }

  return children;
}
