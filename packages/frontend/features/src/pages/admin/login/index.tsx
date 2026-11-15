import { useTranslations } from "next-intl";
import { Card } from "@repo/frontend/ui";
import { ModeratorLoginForm } from "./components/moderator-login-form";

export default function ModeratorLoginPage() {
  const t = useTranslations("auth.moderatorLogin");

  return (
    <Card className="w-[400px] max-w-full border-none p-0 shadow-none">
      <Card.Header className="p-0">
        <h1 className="mb-0 text-2xl font-bold md:text-4xl">{t("title")}</h1>
        <p className="text-muted">{t("subtitle")}</p>
      </Card.Header>

      <ModeratorLoginForm />
    </Card>
  );
}
