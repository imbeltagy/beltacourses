"use client";

import { useTranslations } from "next-intl";
import { Card } from "@repo/frontend/ui";
import { AuthCard } from "../auth-card";
import { BackToLoginLink } from "../back-to-login-link";

export function ResetLinkSent() {
  const t = useTranslations("auth.resetLinkSent");

  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <Card.Footer className="p-0">
        <BackToLoginLink />
      </Card.Footer>
    </AuthCard>
  );
}
