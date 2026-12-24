import type { Metadata } from "next";
import { safeRedirectPath } from "../../../utils/safe-redirect-path";
import { RegisterContent } from "./components/register-content";
import { isSignUpRole } from "./constants";

/** `redirect_to` can hold an invitation token, so the URL must not be sent as a Referer. */
export const metadata: Metadata = { referrer: "no-referrer" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  return (
    <RegisterContent
      role={isSignUpRole(params.role) ? params.role : undefined}
      redirectTo={safeRedirectPath(params.redirect_to)}
    />
  );
}
