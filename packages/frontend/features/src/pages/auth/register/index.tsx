import { useTranslations } from "next-intl";
import { AuthCard } from "../../../components/auth-card";
import { AuthSwitchLink } from "../../../components/auth-switch-link";
import { RegisterForm } from "./components/register-form";

export default function RegisterPage() {
  const t = useTranslations("auth.register");

  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <RegisterForm />
      <AuthSwitchLink
        question={t("haveAccount")}
        label={t("loginInstead")}
        href="/login"
      />
    </AuthCard>
  );
}
