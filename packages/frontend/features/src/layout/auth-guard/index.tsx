import type { ReactNode } from "react";
import { redirect } from "@repo/frontend/i18n/navigation";
import type { Locale } from "@repo/frontend/i18n/routing";
import { hasSessionCookie } from "../../utils/has-session-cookie";

export async function AuthGuard({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  if (!(await hasSessionCookie())) {
    redirect({ href: "/login", locale });
  }

  return children;
}
