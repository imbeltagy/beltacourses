import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { redirect } from "@repo/frontend/i18n/navigation";
import { hasSessionCookie } from "../../../utils/has-session-cookie";
import { ResetPasswordContent } from "./components/reset-password-content";

/** The token is in the URL, so the URL must not be sent as a Referer. */
export const metadata: Metadata = { referrer: "no-referrer" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, hasSession, locale] = await Promise.all([
    searchParams,
    hasSessionCookie(),
    getLocale(),
  ]);
  const token = typeof params.token === "string" ? params.token : "";

  if (!token && !hasSession) redirect({ href: "/login", locale });

  return (
    <ResetPasswordContent
      key={token}
      token={token}
      hasSession={hasSession}
      isFirstPassword={params.first_password === "true"}
    />
  );
}
