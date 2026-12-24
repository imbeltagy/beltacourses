import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { redirect } from "@repo/frontend/i18n/navigation";
import { hasSessionCookie } from "../../../utils/has-session-cookie";
import { safeRedirectPath } from "../../../utils/safe-redirect-path";
import { withQuery } from "../../../utils/with-query";
import { RegisterContent } from "./components/register-content";
import { RegisterFromInvitation } from "./components/register-from-invitation";
import { isSignUpRole } from "./constants";

/** The query can hold an invitation token, so the URL must not be sent as a Referer. */
export const metadata: Metadata = { referrer: "no-referrer" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const invitationToken = params.invitation_token;

  if (typeof invitationToken === "string") {
    const [hasSession, locale] = await Promise.all([
      hasSessionCookie(),
      getLocale(),
    ]);

    // The invitation page knows what to do with someone who is signed in.
    if (hasSession) {
      redirect({
        href: withQuery("/invitation", { token: invitationToken }),
        locale,
      });
    }

    return (
      <RegisterFromInvitation key={invitationToken} token={invitationToken} />
    );
  }

  return (
    <RegisterContent
      role={isSignUpRole(params.role) ? params.role : undefined}
      redirectTo={safeRedirectPath(params.redirect_to)}
    />
  );
}
