import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "../../../components/auth-card";
import { safeRedirectPath } from "../../../utils/safe-redirect-path";
import { ModeratorLoginForm } from "./components/moderator-login-form";

export const metadata: Metadata = { referrer: "no-referrer" };

export default async function ModeratorLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ redirect_to }, t] = await Promise.all([
    searchParams,
    getTranslations("auth.moderatorLogin"),
  ]);

  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <ModeratorLoginForm redirectTo={safeRedirectPath(redirect_to)} />
    </AuthCard>
  );
}
