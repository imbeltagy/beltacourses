import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "../../../components/auth-card";
import { AuthSwitchLink } from "../../../components/auth-switch-link";
import { safeRedirectPath } from "../../../utils/safe-redirect-path";
import { withQuery } from "../../../utils/with-query";
import { LoginForm } from "./components/login-form";

/** `redirect_to` can hold an invitation token, so the URL must not be sent as a Referer. */
export const metadata: Metadata = { referrer: "no-referrer" };

/**
 * The page itself stays a server component — only the form below it is
 * `"use client"`. `apps/*` re-export this as the route's `page.tsx`.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, t] = await Promise.all([
    searchParams,
    getTranslations("auth.login"),
  ]);
  const redirectTo = safeRedirectPath(params.redirect_to);

  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <LoginForm redirectTo={redirectTo} />
      <AuthSwitchLink
        question={t("noAccount")}
        label={t("createAccount")}
        href={withQuery("/register", { redirect_to: redirectTo })}
      />
    </AuthCard>
  );
}
