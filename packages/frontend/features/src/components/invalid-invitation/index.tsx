"use client";

import { useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";
import { AuthCard } from "../auth-card";
import { GoHomeLink } from "../go-home-link";
import { IconBox } from "../icon-box";

export function InvalidInvitation() {
  const t = useTranslations("invitation.invalidLink");

  return (
    <AuthCard
      icon={
        <IconBox>
          <TriangleAlert className="text-warning size-6" />
        </IconBox>
      }
      title={t("title")}
      subtitle={t("subtitle")}
    >
      <GoHomeLink />
    </AuthCard>
  );
}
