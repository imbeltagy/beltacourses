import { useTranslations } from "next-intl";
import { AuthCard } from "../../../components/auth-card";
import { AuthSwitchLink } from "../../../components/auth-switch-link";
import { LoginForm } from "./components/login-form";

/**
 * The page itself stays a server component — only the form below it is
 * `"use client"`. `apps/*` re-export this as the route's `page.tsx`.
 */
export default function LoginPage() {
  const t = useTranslations("auth.login");

  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <LoginForm />
      <AuthSwitchLink
        question={t("noAccount")}
        label={t("createAccount")}
        href="/register"
      />
    </AuthCard>
  );
}
