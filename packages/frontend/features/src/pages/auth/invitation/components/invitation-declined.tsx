"use client";

import { useTranslations } from "next-intl";
import { Mail } from "lucide-react";
import { AuthCard } from "../../../../components/auth-card";
import { GoHomeLink } from "../../../../components/go-home-link";
import { IconBox } from "../../../../components/icon-box";

export function InvitationDeclined({ academyName }: { academyName: string }) {
  const t = useTranslations("invitation.declined");

  return (
    <AuthCard
      icon={
        <IconBox>
          <Mail className="text-primary size-6" />
        </IconBox>
      }
      title={t("title")}
      subtitle={t("subtitle", { academy: academyName })}
    >
      <GoHomeLink />
    </AuthCard>
  );
}
