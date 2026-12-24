"use client";

import { useTranslations } from "next-intl";
import { Building2 } from "lucide-react";
import { AuthCard } from "../../../../components/auth-card";
import { GoHomeLink } from "../../../../components/go-home-link";
import { IconBox } from "../../../../components/icon-box";

export function AcademyUnavailable({
  reason,
}: {
  reason: "notFound" | "forbidden";
}) {
  const t = useTranslations(`academies.${reason}`);

  return (
    <div className="flex justify-center py-6">
      <AuthCard
        icon={
          <IconBox>
            <Building2 className="text-primary size-6" />
          </IconBox>
        }
        title={t("title")}
        subtitle={t("subtitle")}
      >
        <GoHomeLink />
      </AuthCard>
    </div>
  );
}
