import type { Metadata } from "next";
import { safeRedirectPath } from "../../../utils/safe-redirect-path";
import { ForgotPasswordContent } from "./components/forgot-password-content";

/** `redirect_to` can hold an invitation token, so the URL must not be sent as a Referer. */
export const metadata: Metadata = { referrer: "no-referrer" };

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { redirect_to } = await searchParams;

  return <ForgotPasswordContent redirectTo={safeRedirectPath(redirect_to)} />;
}
