import { useTranslations } from "next-intl";
import { AuthCard } from "../../../components/auth-card";
import { ModeratorLoginForm } from "./components/moderator-login-form";

export default function ModeratorLoginPage() {
  const t = useTranslations("auth.moderatorLogin");

  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <ModeratorLoginForm />
    </AuthCard>
  );
}
