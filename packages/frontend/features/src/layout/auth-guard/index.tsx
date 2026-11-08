import type { ReactNode } from "react";
import { redirect } from "@repo/frontend/i18n/navigation";
import type { Locale } from "@repo/frontend/i18n/routing";
import { Cookies, getCookie } from "@repo/frontend/utils/cookies";

export async function AuthGuard({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  const hasSession =
    (await getCookie(Cookies.ACCESS_TOKEN)) ||
    (await getCookie(Cookies.REFRESH_TOKEN));

  if (!hasSession) {
    redirect({ href: "/login", locale });
  }

  return children;
}
